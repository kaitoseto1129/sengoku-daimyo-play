import { k2Swap } from './k2_ki.js';   // 01/01 T5 共通の木
// 01/01 K1832 ④ 前の戦に勝った人にだけ始めの台詞を替える（docs/specs/k1832_noda_0101.md）
import { maeKatta } from './cleared.js';
import { useTerrain } from './asset_manifest.js';
import { k1444s } from './k1444s.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rockShape, rockTuftShape, groundRocks } from './rock_shape.js';
import { drawGroundAt } from './render_camera.js';
import { dirtTex, mudTex, leafTex } from './nature.js';
import { pressureTick } from './battle_pressure.js';
import { localClear } from './army_local_way.js';
import { seenSpot, inFrameSpot } from './spawn_sight.js';
import { evPerson } from './b_ev6.js';
// ======================================================================
// 織田家編　田野の戦い・天目山（天正十年三月十一日）
// 高遠城が落ちると、武田の家臣は次々に離れていった。武田勝頼は新府城を焼いて、小山田信茂の岩殿城を頼ったが、
// 小山田にも背かれ、わずかな供と天目山のふもとの田野へ逃れた。滝川一益の手がこれを追いつめ、勝頼は自害した。
// 狭い崖道で土屋昌恒が一人で多くの敵を防いだ（片手千人斬り）という話は、のちの伝えである。
// 自分は滝川の先手。谷道の押し合い → 崖道で鉄砲の合図 → 平屋敷の柵の口 → 最後の寄せ。
// 向き：西南西から東北東への谷筋を +x に合わせて復元。田野は谷の奥。細かな寸法は推定。
// ======================================================================
import { nobori, hut, tawara, jinmaku, jinCamp, yagura, shogi, takataba } from './props.js';
import { farSight } from './far_sight.js';
import { flagTexture, jinmakuTexture } from './textures.js';
import { placeGroup } from './b_opening.js';
import { RANKS } from './state.js';
import { demRelief, demDetail } from './dem.js';
import { gauss, enemyGroup, allyGroup, wallLine } from './bhelp.js';
import { dress } from './b_inabayama.js';
import { distToPolyline } from './world.js';
import { sfx } from './audio.js';
import { battleEvent, EVENT_VOLLEY } from './battle_events.js';
import { KIT } from './b_nagashinojo.js';
import { depthBot } from './b_depth.js';
import { ownTask } from './k1489_task.js';
import { jinkeiPoint } from './jinkei.js';
import { timeslipField } from './timeslip_field.js';
import { rippleWater } from './world_water.js';
import { liteMat } from './world_vegetation_materials.js';
import { fujinRealN, FUJIN } from './fujin_layout.js';
// 11/29 01:00 UTC クラウド 田野の持ち主（K564・iPhone 高）：記憶の量を返さない iPhone で始めの百五秒が 262〜268（上限250）＝布陣の表が本人の
//   八十m 内の後備えを上限＋12 まで立てていた → 伊賀・有岡と同じく携帯だけ表の空きを十五引く（パソコンは tRoomPC 0＝今まで通り・記憶の予算のある携帯は tRoomMem のまま）
//   01:05 同：記憶の予算のある携帯（mem=4・予算205）も 15〜120秒に 205〜210 と三秒ごとの外しの間に五人越えた → 表の空きを −12 から −17 に
if (FUJIN.tano) Object.assign(FUJIN.tano, { tRoom: -15, tRoomPC: 0, tRoomMem: -17 });
import { isTouch as TANO_TOUCH } from './touch.js';
import { isEn, addEn } from './i18n.js';
import { viewCull as meshViewCull } from './terrain_view.js';   // 12/04 F18：雪の斑（場の全部で一つの形）を見える升だけ送る
import { cullBundle } from './field_cull.js';   // 12/05 F18：岩・川石を画面に入る物だけ送る（遠さで切らない）
import { splitCells } from './im_cells.js';   // 12/04 K736：杉の葉の束を升目に分け、見えない遠さの升目は描かない（iPhone）
import { takatoMemCap } from './takato/memcap.js';   // 11/28 K564 記憶4GB 以下の携帯（予算205）で本物の兵を予算の内へ（高遠・山中城と同じ手）
// K516 英語版：英語の時だけ田野の字の表を読み終えてから戦を組む（日本語の時は読まない・重さ0）
import { TK, TA_HALF, TA_SEG, TA_AREA } from './tano/wide.js';   // 12/09 クラウドわ K834
if (isEn()) { try { addEn((await import('./i18n_tano.js')).default); } catch (e) {} }
// 足軽大将候補より上（信長で遊ぶ時は除く）：任務の文を「一手を預かる」者の役目に
const HI = (rt) => !rt.G.lord && (rt.G.rank || 0) >= 3;

// 谷の道（西から東へ上る）
const ROAD = [[-190, 6], [-120, -4], [-60, 4], [-10, -2], [30, 2], [70, -4], [120, 2], [180, -6]];
// 田野より奥は北の天目山へ続く。寺そのものは戦場の外で、ここへ縮めて置かない。
// 戦う道筋とは分け、任務の行き先や柵の口を変えない。曲がりと幅は復元値。
const UPPER_ROAD = [[180, -6], [180, -48], [170, -140], [170, -230]];
const roadDistance = (x, z) => Math.min(distToPolyline(x, z, ROAD), distToPolyline(x, z, UPPER_ROAD));
const valleyFloor = (x, z) => (x + 200) * 0.05 + Math.max(0, Math.min(1, (x - 148) / 12)) * Math.max(0, -z - 6) * 0.05;
// 上流から下流へ。崖道では川岸が道へ寄る。
const RIVER = [[194, -230], [198, -140], [206, -48], [230, 22], [72, 22], [60, 11], [24, 11], [16, 22], [-230, 22]];
// 谷道を横切る沢。描く川筋と渡る時の減速に同じ点・幅を使う。
const BROOK_HALF = 1.6;
const BROOK = Array.from({ length: 65 }, (_, i) => {
  const t = i / 64;
  return [-48 + Math.sin(t * 7.1) * 2.2 + Math.sin(t * 17.3) * 0.6 + t * 6, -26 + t * 47];
});
const brookWidth = (i) => BROOK_HALF * (0.8 + 0.4 * Math.sin(i * 0.9));
function inBrook(x, z) {
  // 沢の近くだけ調べる。毎歩配列や座標を作らない。
  if (x < -53 || x > -36 || z < -28 || z > 23) return false;
  for (let i = 1; i < BROOK.length; i++) {
    const a = BROOK[i - 1], b = BROOK[i], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    const width = brookWidth(i - 1) * (1 - t) + brookWidth(i) * t;
    if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < width) return true;
  }
  return false;
}
const DEM_RELIEF = { inner: 55, fade: 40, ax: 0, xy: 4, scale: 0.25 };
const NARROW = { x0: 20, x1: 60 };          // 崖道（道の幅が狭い所）
// 道の印の半幅八歩は崖道の平場より広い。入口・出口を含む切岸では、
// 道扱いの例外より実際の勾配を優先する。谷の床と屋敷の道順は変えない。
// 12/01 K738：足場の判定は兵ごとに毎コマ何度も呼ぶ。道までの距離を数で返すと毎回小さな箱を作るので、
//   distToPolyline と同じ計算をここで行い、r との比べ（真偽）だけを返す（同じ答え）
// 道の線分ごとの始点・向き・長さの二乗を一度だけ数の板へ（distToPolyline と同じ値）
const ROAD_SEG = (() => {
  const f = new Float64Array((ROAD.length - 1) * 5);
  for (let i = 0; i < ROAD.length - 1; i++) {
    const ax = ROAD[i][0], az = ROAD[i][1], dx = ROAD[i + 1][0] - ax, dz = ROAD[i + 1][1] - az;
    f[i * 5] = ax; f[i * 5 + 1] = az; f[i * 5 + 2] = dx; f[i * 5 + 3] = dz; f[i * 5 + 4] = dx * dx + dz * dz || 1;
  }
  return f;
})();
function roadDistCmp(x, z, r, over) {
  let best = Infinity;
  for (let k = 0; k < ROAD_SEG.length; k += 5) {
    const ax = ROAD_SEG[k], az = ROAD_SEG[k + 1], dx = ROAD_SEG[k + 2], dz = ROAD_SEG[k + 3];
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / ROAD_SEG[k + 4]));
    const px = ax + dx * t - x, pz = az + dz * t - z, q = px * px + pz * pz;
    // 一つの線分で r の内なら、最小も r の内（sqrt は単調）。そこで打ち切る
    if (Math.sqrt(q) <= r) return !over;
    best = Math.min(best, q);
  }
  const d = Math.sqrt(best);
  return over ? d > r : d <= r;   // NaN の時も元と同じく両方 false
}
function tanoCliffBlocked(world, x, z) {
  return x >= NARROW.x0 - 6 && x <= NARROW.x1 + 6 &&
    roadDistCmp(x, z, 4.2, true) && world.slopeTan(x, z) > world.def.climbTan;
}
const TANO = { x: 120, z: 2 };              // 田野（勝頼の最後の陣）
const FIRST_JOIN = { x: -62, z: 4 };
const JOIN_AT = { x: -84, z: 2 };   // 12/05 クラウド田野：合流の印は先手の頭（下の steps の approach）
const NO_FOES = [];
// 待機線へ着く前は進む向きを示す。距離は印の欄へまとめ、任務の文を折り返さない。
function tanoWaitText(rt) {
  const C = rt.flags.dp?.cur, p = rt.player.u.pos;
  if (!C?.waiting) return '四郎作の射手の後ろで構えよ';
  const d = Math.hypot(p.x - C.waitAt.x, p.z - C.waitAt.z);
  if (d > 4) return `四郎作の射手の後ろへ${p.x > C.waitAt.x + 2 ? '下がれ' : '進め'}`;
  return rt.flags.tgun?.order !== 'hold' ? '四郎作で射手を守れ' : '四郎作で射手の前を守れ';
}
// 山腹の上だけ傾きを徐々に寝かせる。高さ四十で急に折れる平らな稜線を作らない。
// 下の二十までは従来と同じ。道・崖道の足場と川岸の低い段は動かさない。
const bankRise = (distance, slope) => {
  const rise = Math.max(0, distance) * slope;
  return rise <= 20 ? rise : 20 + 20 * (1 - Math.exp(-(rise - 20) / 20));
};

// 田野は城下ではなく山間の里。景徳院は戦後の建立なので、この戦には置かない。
// 民家・人数・細道の位置は推定復元。僧と商人は里を通る者として描く。
// 平屋敷の外の山側を東へ抜け、同じ川岸のまま天目山へ上る道へ逃がす。
const PEOPLE_PATH = [[78, -38], [150, -38], [180, -48]];
const PEOPLE_EXIT = [{ x: 180, z: -65 }, { x: 176, z: -102 }, { x: 170, z: -140 }, { x: 170, z: -218 }];
const PEOPLE_BANDS = [
  { x: 84, z: -36, kinds: ['farmer', 'farmer', 'woman', 'child', 'elder'], mode: 'watch',
    route: [{ x: 84, z: -48 }, { x: 106, z: -48 }, { x: 150, z: -38 }, { x: 180, z: -48 }, ...PEOPLE_EXIT] },
  { x: 154, z: -39, kinds: ['farmer', 'merchant', 'monk', 'woman', 'child'], mode: 'watch',
    route: [{ x: 180, z: -48 }, ...PEOPLE_EXIT] },
];
const peopleDistance = (x, z) => distToPolyline(x, z, PEOPLE_PATH);

// 備えごとの人数・細かな持ち場は復元値。総勢とは別に本物の兵を増やさない。
// 名の伝わらない持ち場に架空の将を置かず、旗と紋は既存の家の物で示す。
function sonaePlan(name, team, honjin, facing, rows) {
  const sn = Math.sin(facing), cs = Math.cos(facing);
  return { name, team, honjin, facing, sonae: rows.map(([id, role, general, soldiers, x, z, face, flag, mon, count = 0, w = 14, d = 8]) => ({
    id, role, general, soldiers, at: { right: (x - honjin.x) * cs - (z - honjin.z) * sn, front: (x - honjin.x) * sn + (z - honjin.z) * cs },
    facing: face, flag, mon, count, w, d, bindOnly: count === 0,
  })) };
}

// 侍四十一人（父子を含む）を五つの持ち場へ配る。非戦の者は含めない。
// 谷では大きな陣形を開けない。長蛇は道に沿う復元の呼び名で、史料の陣名ではない。
const TANO_ATTACK = sonaePlan('長蛇', 0, { x: -188, z: 0 }, Math.PI / 2, [
  // 12/31 調べ物の帳 O15（K1984）：先手は『信長公記』の滝川儀太夫（益重）・篠岡平右衛門。?sj1984b=0 で前
  ['front', '先手の槍', (typeof location === 'undefined' || !/[?&]sj1984b=0(&|$)/.test(location.search)) ? '滝川益重・篠岡平右衛門' : '滝川一益の配下', 1700, -152, 0, Math.PI / 2, 'takigawa', 'takigawa'],
  // 個人の紋は不明なので所属する織田の旗に揃える。無地の紋を幟へ渡さない。
  ['kawa', '第二陣', '河尻秀隆', 1500, -208, 0, Math.PI / 2, 'oda', 'oda'],
  ['gun', '先手の鉄砲', '滝川一益の配下', 500, -168, 0, Math.PI / 2, 'takigawa', 'takigawa'],
  ['taki', '指揮所と近習', '滝川一益', 300, -188, 0, Math.PI / 2, 'takigawa', 'takigawa'],
]);
const TANO_DEFEND = sonaePlan('谷道と平屋敷の守り', 1, { x: 138, z: -6 }, -Math.PI / 2, [
  ['valley', '四郎作の下手', '名は伝わらない', 6, 4, 0, -Math.PI / 2, 'takeda', 'takeda'],
  ['rear', '四郎作の控え', '名は伝わらない', 8, 16, 0, -Math.PI / 2, 'takeda', 'takeda'],
  // 11/4 jin（史跡の案内：下手の四郎作で小宮山友晴が討死→鳥居畑の激戦→土屋昌恒らが勝頼のそばで果てる）。
  ['tsuchiya', '四郎作の崖道', '小宮山友晴', 9, 34, 2, -Math.PI / 2, 'takeda', 'takeda'],
  ['fence', '平屋敷の柵の口', '武田勝頼の配下', 10, 110, 0, -Math.PI / 2, 'takeda', 'takeda'],
  ['last', '平屋敷の奥', '土屋昌恒', 6, 136, 0, -Math.PI / 2, 'takeda', 'takeda'],
]);

// 徒歩で狭い谷を守る姿。母衣は付けず、指物は肩幅ほどに収める。
// 袖と威糸を墨色の胴から分け、肘・手首・握る手の輪郭を読めるようにする。
// 本の足軽の姿に合わせ、陣羽織を付けず、藍の小袖と黒漆・赤茶の陣笠を使う。
const TANO_KIT = { horse: false, horo: 0, haori: 0, flagScale: 0.64, cloth: 0x3d3328, lace: 0x8a765c };   // 味方の服に藍・紺を使わない（見分けは敵の頭上の印。10/29 点検表 8）
const ODA = { ...TANO_KIT, flag: 'oda' };
const TAKEDA = { ...TANO_KIT, flag: 'takeda', cloth: 0x665344, lace: 0x9a5740 };
// 開戦の配置より先に兵の定義を用意する。
function uS(n) { return { type: 'samurai', n, o: { weapon: 'spear', reach: 3.4, horse: false } }; }
// 12/12 16:20 UTC クラウド（田野の持ち主・天王寺の関所 ✕ 点50：百m の内の敵 21〔天王寺 70〕・斬り合い 4〔21〕）：谷道の物見・殿・二の手は侍だけで二十六人。
//   新府を出た勝頼の一行は侍分四十一人のほかに槍を担ぐ中間・小者を連れていた（信長公記の四十一人は侍分の数）。谷道の三つの組に中間の槍を足し、まとまった数で道を塞ぐ。
//   16:30 四郎作の下手と控え（谷の平ら・幅八）にも中間を八人ずつ。崖道（小宮山・幅五）・柵・屋敷の侍分四十一人は変えない。?k1212tz=0 で前（侍だけ）
const K1212TZ = !/[?&]k1212tz=0(&|$)/.test(globalThis.location?.search || '');
const K1228HN_OFF = /[?&]k1228hn=0(&|$)/.test(globalThis.location?.search || '');   // 12/28 08:40 安倍・小宮山のとどめ待ち（update の頭）
const K1219FZ = !/[?&]k1219fz=0(&|$)/.test(globalThis.location?.search || '');
function tanoChugen(n) { return K1212TZ ? [{ type: 'ashigaru', n, o: { weapon: 'spear', reach: 3.2, horse: false } }] : []; }
function uA(n, spear) { return { type: 'ashigaru', n, ...(spear ? { o: { spear } } : {}) }; }
// 名のある将の威糸は具足の表に任せる。徒歩・小指物の指定だけは谷道に合わせる。
function tanoNamedDress(s, kit) {
  const { lace, ...fieldKit } = kit;
  return dress([s], fieldKit);
}
// 無名の味方は三人に一人だけ指物を付ける。将と隊旗を残し、顔と槍先を読ませる。
// 染めと笠の褪せ、指物の配分は場面の補完。
// 将本人の紋と人数は保ち、三通りの既存の形・材質を設営時だけ使う。
function tanoAllyDress(list, kit) {
  return list.flatMap((s) => {
    if (s.o?.name) return tanoNamedDress(s, kit);
    const variants = [];
    for (let i = 0; i < 3; i++) {
      const n = Math.floor((s.n + 2 - i) / 3);
      if (!n) continue;
      // 12/11 クラウド（kaito_play_1211 の37「旗の無い者がいて敵味方が分からない」）：無名の味方も全員に指物（?k1211tano=0 で前の三人に一人）
      variants.push({ ...s, n, o: { ...kit, ...s.o, flag: i === 0 || K1211TANO ? kit.flag : null,
        flagScale: (kit.flagScale || 0.64) * (1 - i * 0.08),
        // 胴は黒漆・錆地・茶漆の三通り（前は灰の三色で、侍の並びが灰・黒の同じ形に見えた。11/1）
        // 11/8 critic60 田野 9：一つ目の組（黒漆・墨の布・墨の笠）が顔も甲冑の目も無い真っ黒な人影に見えた。黒漆は照りの読める濃い灰茶に、布は煤けた茶に
        armor: [0x3c3630, 0x5a4632, 0x4e3020][i],
        cloth: [0x4a4034, 0x4a3d2c, 0x5a4632][i], lace: [kit.lace, 0x85715a, 0x7a4a2a][i],
        hatColor: [0x3a3631, 0x63392e, 0x4a3e30][i] } });
    }
    return variants;
  });
}

// 無名の守兵は二人に一人の指物。赤茶の袖と威で、旗のない時も味方と分ける。
// 名のある将の具足は保つ。人数と得物は変えず、設営時だけ二通りへ分ける。
function tanoGuardDress(list) {
  return list.flatMap((s) => {
    if (s.o?.name) return tanoNamedDress(s, TAKEDA);
    const marked = Math.ceil(s.n / 2), plain = s.n - marked;
    // 11/8 critic60 田野 10：明るい赤茶の布が短い腰の物と白っぽい太ももに見え、甲斐の侍に見えなかった。袴と小袖を煤けた焦げ茶、威を暗い朱に
    const kit = { ...TAKEDA, armor: 0x4a3830, cloth: 0x3e3129, lace: 0x7a3a2a };
    const variants = [{ ...s, n: marked, o: { ...kit, ...s.o } }];
    if (plain) variants.push({ ...s, n: plain, o: { ...kit, ...s.o, ...(K1211TANO ? {} : { flag: null }) } });   // 12/11 クラウド（kaito_play_1211 の37）：守兵も全員に指物
    return variants;
  });
}

// 実測の山は道から離れた遠景だけ。読込時刻で道や屋敷の床を変えない。
let tanoDem = null, heightDem = null, heightFixed = false;
useTerrain('dem_tano', (data) => { tanoDem = data; heightDem = null; heightFixed = false; });
function height(x, z) {
  if (!heightFixed) { heightFixed = true; heightDem = tanoDem; }
  const b = heightBase(x, z);
  const upperFade = Math.max(0, Math.min(1, (distToPolyline(x, z, UPPER_ROAD) - 24) / 30));
  let ground = b + (heightDem ? demRelief(heightDem, x, z, DEM_RELIEF) * upperFade : 0);
  // 谷の両側の山肌に、日川の谷の実測の尾根と沢の凹凸を足す（国土地理院）。道・川・里・屋敷から離れた斜面だけ。
  if (heightDem) {
    const away = Math.max(0, Math.min(1, (roadDistance(x, z) - 22) / 14)) * Math.max(0, Math.min(1, (distToPolyline(x, z, RIVER) - 14) / 10))
      * Math.max(0, Math.min(1, (peopleDistance(x, z) - 20) / 10)) * Math.max(0, Math.min(1, (Math.hypot(x - TANO.x, z - TANO.z) - 36) / 12)) * upperFade;
    if (away > 0) ground += away * demDetail(heightDem, x, z, { xy: 4, win: 60, scale: 0.2 });
  }
  // 民家と細道だけに緩い段を作る。谷道・崖道・屋敷の戦う床は変えない。
  let blend = Math.max(0, Math.min(1, (18 - peopleDistance(x, z)) / 8)) * Math.max(0, Math.min(1, (-z - 24) / 6));
  blend = blend * blend * (3 - 2 * blend);
  let settled = ground + (valleyFloor(x, z) + 1.5 - ground) * blend;
  // 道沿いの小屋だけに小さな平場を切る。最高の隅へ家全体を持ち上げ、
  // 谷側へ背の高い板の土台を露出させない。道と川の床は保つ。
  for (const site of HUT_TERRACES) {
    let terrace = Math.max(0, Math.min(1, Math.min((4.2 - Math.abs(x - site.x)) / 1.2, (3.2 - Math.abs(z - site.z)) / 1.2)));
    terrace = terrace * terrace * (3 - 2 * terrace);
    settled += (site.y - settled) * terrace;
  }
  return settled;
}
const GAKE_SA = !/[?&]k1230sag=0(&|$)/.test(globalThis.location?.search || '');
function heightBase(x, z) {
  // 平屋敷は水平な小さな平場。谷道と川床は上流へ単調に上る。
  let h = valleyFloor(x, z);
  const yardBlend = Math.max(0, Math.min(1, Math.min(x - 100, 148 - x, z + 18, 20 - z) / 4));
  const d = roadDistance(x, z);
  // 幅と傾斜を入口・出口の十二歩でつなぐ。縦の切断面を作らず、道の中央は保つ。
  const enter = Math.max(0, Math.min(1, (x - NARROW.x0 + 6) / 12));
  const leave = Math.max(0, Math.min(1, (NARROW.x1 + 6 - x) / 12));
  const narrow = enter * enter * (3 - 2 * enter) * leave * leave * (3 - 2 * leave);
  const half = 14 - 7.5 * narrow;
  if (z < 0) {
    // 崖道の切岸にも幅のある岩鼻と沢を付け、長い一枚の斜面を作らない。
    // 道の八歩以内は保ち、山側の傾きだけをなだらかに変える。
    let bank = Math.max(0, Math.min(1, (d - 8) / 10));
    bank = bank * bank * (3 - 2 * bank);
    const fold = Math.sin(x * 0.095 + Math.sin(z * 0.065)) * 0.22;
    h += bankRise(d - half, (0.7 + 1.1 * narrow) * (1 + bank * fold));
  }
  else {
    // 川側は下へ落ちる。両側に上りの崖を作らない。
    h -= Math.min(10, Math.max(0, d - half) * (0.6 + 0.7 * narrow));
    h += bankRise(d - 32, 0.8);
  }
  h += 40 * gauss(x, z, 160, -140, 9000) * Math.min(1, Math.max(0, d - 24) / 30);
  const riverD = distToPolyline(x, z, RIVER);
  // 道と川床の外だけに尾根と浅い沢を重ね、一様な斜面を崩す。
  const relief = Math.max(0, Math.min(1, (d - 18) / 24)) * Math.max(0, Math.min(1, (riverD - 10) / 12));
  h += relief * (3.2 * Math.sin(x * 0.075 + z * 0.035) + 1.8 * Math.sin(z * 0.16 - x * 0.045));
  // 道から十四歩より外の切岸だけに、浅い沢と張り出しを作る。
  // 一定の傾きの長い壁を崩す。兵の通る床・川床・屋敷の平場は保つ。
  let shoulder = Math.max(0, Math.min(1, (d - 14) / 12));
  shoulder = shoulder * shoulder * (3 - 2 * shoulder);
  const dryBank = Math.max(0, Math.min(1, (riverD - 6) / 8));
  h += shoulder * dryBank * (1 - yardBlend) *
    (3.4 * Math.sin(x * 0.12 + Math.sin(z * 0.06) * 1.4) + 1.6 * Math.cos(z * 0.19 - x * 0.07));
  // 大きな沢の凹みと岩尾根を先に作り、細い溝だけの平滑な壁にしない。
  // 道肩から十八歩の内と川床・屋敷は従来の高さを保つ。
  const spur = Math.sin(x * .058 + Math.sin(z * .033) * .8);
  const ravine = Math.pow(Math.max(0, 1 - Math.abs(spur) * 2.8), 2);
  h += relief * dryBank * (1 - yardBlend) * (3.8 * spur - 7 * ravine);
  // 沢筋の細い侵食と層状の岩棚。
  const seam = Math.sin(x * .19 + Math.sin(z * .07) * 1.3);
  const gully = Math.pow(Math.max(0, 1 - Math.abs(seam) * 3.5), 2);
  h += relief * dryBank * (1 - yardBlend) * (1.1 * Math.sin(z * .48 + x * .055) - 4.2 * gully);
  if (riverD < 6) {
    const t = 1 - riverD / 6;
    h += (valleyFloor(x, z) - 7 - h) * t * t * (3 - 2 * t);
  }
  // 12/30 22 UTC クラウドさ（K1756-94 田野の残り【難】「崖の高さ・谷底が写らない」）：崖道（NARROW）の川側は道から七m しか落ちず、
  //   日川の深い谷の上の崖道に見えなかった。崖道の区間だけ、道の平場（half）の一m 外から日川の岸までを四m 掘り下げ十一m の崖に
  //   （川床と水面も下がる＝水面は heightAt に付く）。川は西（下手）へ流れるので、下手は谷の勾配（一m に 0.05）と同じ割合で八十m かけて戻し、
  //   水が上り坂を流れないようにする（上手の入口は早瀬になる）。兵の歩く道（中央から四m）・平場・山側は一つも変えない。?k1230sag=0 で前
  if (GAKE_SA && z > 0 && x > -60 && x < NARROW.x1 + 6) {
    const along = x > 40 ? leave * leave * (3 - 2 * leave) : x >= 24 ? 1 : Math.max(0, 1 - (24 - x) / 80);
    let cut = Math.max(0, Math.min(1, (d - half - 1) / 2));
    cut = cut * cut * (3 - 2 * cut);
    let near = Math.max(0, Math.min(1, (riverD - 3) / 6));
    near = 1 - near * near * (3 - 2 * near);
    h -= 4 * along * cut * near;
  }
  // 川側の肩だけを浅く欠き、長い直線の天端を崩す。
  // 通る道の八歩以内・川床の六歩以内・屋敷の平場は削らない。
  if (z > 0 && d > 8 && riverD > 6) {
    let bank = Math.max(0, Math.min(1, (d - 8) / 5)) * Math.max(0, Math.min(1, (26 - d) / 8));
    bank = bank * bank * (3 - 2 * bank);
    let dry = Math.min(1, (riverD - 6) / 4);
    dry = dry * dry * (3 - 2 * dry);
    const pocket = 0.5 + 0.5 * Math.sin(x * 0.16 + Math.sin(x * 0.053) * 1.7 + z * 0.09);
    h -= 1.6 * bank * dry * pocket * pocket * (1 - yardBlend);
  }
  return h + (16 - h) * yardBlend * yardBlend * (3 - 2 * yardBlend);
}

// 平場の高さは読み込み時に一度だけ求め、足場を調べる時には使い回す。
const HUT_TERRACES = [{ x: -108, z: -19, y: heightBase(-108, -19) }, { x: -18, z: -20, y: heightBase(-18, -20) }];

// 隊の要だけでなく、一人ずつの行き先も谷道と柵の口を通す。
// 横へ広がる持ち場をそのまま追うと、崖や川岸で止まってしまう。
const inYard = (x, z) => x >= 104 && x <= 144 && z >= -14 && z <= 16;
// 川側の道肩より低い所へは踏み出さない。道の曲がりと屋敷の平場は保つ。
// 一歩ごとの高低差だけでは、ゆっくり押される兵が川底まで下り続けてしまう。
function tanoBankFoot(world, x, z) {
  return z <= 0 || inYard(x, z) || roadDistCmp(x, z, 6, false) ||
    world.heightAt(x, z) >= valleyFloor(x, z) - 0.45;
}
// 押し合いでも、歩行と同じ切岸の境を守る。川側だけでは山側へ押し出される。
function tanoBodyFoot(world, x, z) {
  return tanoBankFoot(world, x, z) && !tanoCliffBlocked(world, x, z);
}
// 回転した屋敷の壁と軒から離れた四隅。設営と同じ家だけを避ける。
// 12/28 10:15 UTC クラウド 田野の持ち主（act bot --mobile 1005 の771秒〔倒れ〕：屋敷の段で本人が (133,-6) に速0 のまま四十秒、土屋の旗本五人に突かれて倒れた。
//   12/27 22:45 の三本〔(140,-6)・(133,-12)〕と同じ所）：北東の隅 (134,-6) は 12/05 に足した陣幕（本人だけを止める幕・x132.5〜143.5・z-13.5〜-5.5）の内側で、
//   西の隅 (122,-6) から隅へ向かう本人が幕の西の壁に当たって止まっていた → 隅を幕の南の壁の外 (134.5,-4.7) へ。兵・湧き・描く物は触らない（?k1228yc=0 で前）
const K1228YC_OFF = /[?&]k1228yc=0(&|$)/.test(globalThis.location?.search || '');
const YARD_CORNERS = [{ x: 122, z: -6 }, K1228YC_OFF ? { x: 134, z: -6 } : { x: 134.5, z: -4.7 }, { x: 134, z: 6 }, { x: 122, z: 6 }];
const YARD_EXIT = { x: 108, z: 0 };
// 三人の居所そのものへ押し込まず、家の北東の空いた庭から見届ける。
const YARD_WITNESS = { x: 136, z: -10 };
// 12/05 クラウド 田野の持ち主（⑥写真 0932_3：勝利の時に肩越しの目が武田菱の陣幕の西の壁を向き、内の父子の最期が映らなかった）。
//   陣幕（中 138,-9.5・幅11・奥8・南の口4）の布の壁を、目と父子の間の線が横切るかを見る。
const TANO_CURTAIN = [[132.5, -13.5, 143.5, -13.5], [132.5, -13.5, 132.5, -5.5], [143.5, -13.5, 143.5, -5.5], [132.5, -5.5, 136, -5.5], [140, -5.5, 143.5, -5.5]];
function crossesCurtain(a, b) {
  for (const [cx, cz, dx, dz] of TANO_CURTAIN) {
    const d1 = (b.x - a.x) * (cz - a.z) - (b.z - a.z) * (cx - a.x), d2 = (b.x - a.x) * (dz - a.z) - (b.z - a.z) * (dx - a.x);
    const d3 = (dx - cx) * (a.z - cz) - (dz - cz) * (a.x - cx), d4 = (dx - cx) * (b.z - cz) - (dz - cz) * (b.x - cx);
    if (d1 * d2 < 0 && d3 * d4 < 0) return true;
  }
  return false;
}
function crossesHouse(a, b) {
  let lo = 0, hi = 1;
  for (let axis = 0; axis < 2; axis++) {
    const min = axis === 0 ? 123 : -4.5, max = axis === 0 ? 133 : 4.5;
    const start = axis === 0 ? a.x : a.z, end = axis === 0 ? b.x : b.z;
    const delta = end - start;
    if (Math.abs(delta) < 0.0001) { if (start <= min || start >= max) return false; }
    else {
      const t0 = (min - start) / delta, t1 = (max - start) / delta;
      lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1));
      if (lo >= hi) return false;
    }
  }
  return lo < hi;
}
function valleyWay(army, u, want) {
  const p = u.pos;
  // 柵口の曲がり角は半歩まで進んでから次へ。手当て先の到着幅（一歩半）
  // のままだと、口の手前で止まり、同じ角へ向かい続けてしまう。
  const q = u._tanoWay || (u._tanoWay = { x: 0, z: 0, botRadius: 0.5 });
  q.x = want.x; q.z = want.z;
  const inside = inYard(p.x, p.z), entering = inYard(want.x, want.z);
  // 屋敷から戻る時も家の四隅を回る。奥から口へ直進すると土壁に詰まる。
  // 出口まで来たら、下の判定で西の開口を通って外へ出る。
  if (inside && !entering && (p.x > 109 || Math.abs(p.z) > 2))
    return valleyWay(army, u, YARD_EXIT);
  if (inside && entering) {
    if (!crossesHouse(p, want)) return want;
    let best = Infinity;
    for (const a of YARD_CORNERS) {
      if (crossesHouse(p, a)) continue;
      for (const b of YARD_CORNERS) {
        if (crossesHouse(a, b) || crossesHouse(b, want)) continue;
        const length = Math.hypot(p.x - a.x, p.z - a.z) + Math.hypot(a.x - b.x, a.z - b.z) + Math.hypot(b.x - want.x, b.z - want.z);
        if (length < best) {
          best = length;
          // 本人の到着幅は半歩。隅へ着いたら次の辺へ進め、同じ点で待たせない。
          const next = Math.hypot(p.x - a.x, p.z - a.z) <= 0.6 ? (a === b ? want : b) : a;
          q.x = next.x; q.z = next.z;
        }
      }
    }
    return Number.isFinite(best) ? q : want;
  }
  // 四辺の外から屋敷へ入る時も、西の口まで柵の外を回る。
  if (!inside && entering && p.x >= 104) {
    const sideZ = p.z < 1 ? -18 : 20;
    if (p.x > 144 && p.z > -17 && p.z < 19) { q.x = Math.max(148, p.x); q.z = sideZ; }
    // 柵のすぐ外から西へ斜めに戻すと、北辺・南辺の柵へ押し付け続ける。
    // 先に柵から離れ、外周を西の口まで歩く。
    else if (p.x <= 144 && (p.z < -14 && p.z > -17 || p.z > 16 && p.z < 19)) {
      // 11/28 クラウド 田野の持ち主（act bot 三回に一回 任務失敗）：続きの段で南の柵の際 (120,16) の外へ押された本人が、
      //   柵から離れる行き先 (120,20) が川側の歩けない斜面で、二千秒そこに止まった。柵が破れて間が空いていれば真っ直ぐ庭へ入り、
      //   離れる先が歩けなければ柵に沿って西の口へ回る。
      const inZ = p.z > 16 ? 13 : -11;
      if (army?.wallBetween && !army.wallBetween(p, -1, { x: p.x, z: inZ })) { q.x = p.x; q.z = inZ; }
      else if (army?.world?.walkable && army.world.walkable(p.x, sideZ) === false) { q.x = 100; q.z = p.z; }
      else { q.x = p.x; q.z = sideZ; }
    }
    else { q.x = 100; q.z = p.z; }
    return q;
  }

  // 谷の脇へ出た使番は先に同じ横位置の谷道へ戻す。
  // 奥の道の角へ斜めに走らせると、鳥居畑の北の切岸で足が止まる。
  if (u.group?.isRunner && p.x < 100 && distToPolyline(p.x, p.z, ROAD) > 10) {
    q.x = p.x;
    for (let i = 1; i < ROAD.length; i++) if (p.x <= ROAD[i][0]) {
      const a = ROAD[i - 1], b = ROAD[i];
      q.z = a[1] + (b[1] - a[1]) * Math.max(0, (p.x - a[0]) / (b[0] - a[0]));
      break;
    }
    return q;
  }

  // 崖道の端へ押された兵は、先の曲がりへ斜めに進む前に道へ戻る。
  // 行き先だけを道幅へ収めても、今の足場からの線が切岸を横切ると止まり続ける。
  // 到着待ちを解いて攻撃へ移った兵も対象。交戦中と、まだ放っていない守兵は保つ。
  if ((u.group?.order === 'path' || u.group && !u.group.noAI && !u.group.guardOn) &&
      !u.atk && !(u.swing && !u.swing.done) &&
      p.x >= NARROW.x0 - 6 && p.x <= NARROW.x1 + 6 &&
      distToPolyline(p.x, p.z, ROAD) > 4.2 && !localClear(army, p, want)) {
    for (let i = 1; i < ROAD.length; i++) if (p.x <= ROAD[i][0]) {
      const a = ROAD[i - 1], b = ROAD[i];
      // 真横の一点だけが岩や切岸に掛かっていても、同じ岸の前後から道へ戻る。
      // 遠い集合先へ向き直る前に、実際に歩いて届く短い道を選ぶ。
      for (let k = 0; k < 5; k++) {
        const offset = k === 0 ? 0 : (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.5;
        q.x = Math.max(a[0], Math.min(b[0], p.x + offset));
        q.z = a[1] + (b[1] - a[1]) * (q.x - a[0]) / (b[0] - a[0]);
        q.y = army.world.heightAt(q.x, q.z);
        if (localClear(army, p, q)) return q;
      }
      break;
    }
    q.x = want.x; q.z = want.z;
  }

  // 同じ足場の近い敵には直接寄せる。列の幅へ丸めると、道端の敵へ
  // 届く前に止まり、実在しない「通り口」を探し続けてしまう。
  // 六歩以内・道の中心だけでは、柵前の草地に残った侍を直接追えない。
  // 近い道肩も候補にし、途中の壁・急な段・深い川を既存の歩行判定で確かめる。
  // 柵をまたぐ時と、崖の上下にいる相手は従来の道順を使う。
  if (inside === entering && Math.hypot(want.x - p.x, want.z - p.z) <= 12 &&
      distToPolyline(p.x, p.z, ROAD) < 14 && distToPolyline(want.x, want.z, ROAD) < 14) {
    q.y = army.world.heightAt(want.x, want.z);
    if (Math.abs(q.y - p.y) < 1.2 && localClear(army, p, q)) return want;
  }

  const forward = want.x > p.x;
  // 曲がり角を飛ばさずに通る。近い敵にはその場から打ち込める。
  if (Math.hypot(want.x - p.x, want.z - p.z) > 6) {
    for (let k = 0; k < ROAD.length; k++) {
      const i = forward ? k : ROAD.length - 1 - k;
      const [x, z] = ROAD[i];
      if (forward ? x > p.x + 2 && x < q.x : x < p.x - 2 && x > q.x) { q.x = x; q.z = z; break; }
    }
  }
  let roadZ = ROAD[0][1];
  for (let i = 1; i < ROAD.length; i++) {
    const a = ROAD[i - 1], b = ROAD[i];
    if (q.x <= b[0]) { roadZ = a[1] + (b[1] - a[1]) * Math.max(0, (q.x - a[0]) / (b[0] - a[0])); break; }
    roadZ = b[1];
  }
  // 崖の入口・出口も歩ける幅へ収める。切岸の境目そのものを行き先にしない。
  const half = q.x >= NARROW.x0 - 6 && q.x <= NARROW.x1 + 6 ? 3.2 : 10;
  q.z = Math.max(roadZ - half, Math.min(roadZ + half, q.z));
  if ((p.x <= 104 && q.x > 104) || (p.x > 104 && q.x <= 104)) {
    const z = p.z + (q.z - p.z) * (104 - p.x) / (q.x - p.x);
    if (Math.abs(z) > 2) {
      const before = p.x <= 104 ? 100 : 108;
      const approach = Math.abs(p.z) > 2 || (p.x <= 104 ? p.x < 99 : p.x > 109);
      q.x = approach ? before : p.x <= 104 ? 108 : 100;
      q.z = 0;
      return q;
    }
  }
  return q.x === want.x && q.z === want.z ? want : q;
}

// 道筋と前後の間隔を下知の時だけ用意する。隊の要は歩いて移る。
function roadOrder(g, x, z = 0, formation = 'column', attackOnArrival = false) {
  if (!g || !g.count || g.routed) return;
  // 11/19 クラウド（田野の持ち主 01:50）：描かずの数えで坂の段の初め、後ろの手は打ちかかった先（二十五歩）まで出ていたのに持ち場の要が七歩手前に残り、
  //   列の持ち場が要から道を五十歩後ろへ並んだため、四十一人が本人から七十歩後ろへ一度引き返してから坂を登った（柵の段で本人の前の味方0）。
  //   行く手の側へ兵の真ん中が六歩より出ている時は、要を兵の真ん中へ移してから道を引く。
  if (!g.isPlayerSquad) {
    const c = g.center(g._centerProbe);
    if (c && Number.isFinite(c.x) && (x >= g.anchor.x ? c.x > g.anchor.x + 6 && c.x < x : c.x < g.anchor.x - 6 && c.x > x)) { g.anchor.x = c.x; g.anchor.z = c.z; }
  }
  const path = [[g.anchor.x, g.anchor.z]];
  const forward = x >= g.anchor.x;
  const yardFlank = forward && inYard(x, z) && x >= 116 && z <= -6;
  for (let k = 0; k < ROAD.length; k++) {
    const [rx, rz] = ROAD[forward ? k : ROAD.length - 1 - k];
    if (yardFlank && rx >= 104) continue;
    if (forward ? rx > g.anchor.x + 1 && rx < x : rx < g.anchor.x - 1 && rx > x) path.push([rx, rz]);
  }
  // 屋敷の北脇へは西の口を抜けてから曲がる。道の中心を延ばすと家の壁へ詰まる。
  if (yardFlank) {
    if (g.anchor.x < 108) path.push([108, 0]);
    if (g.anchor.x < 116) path.push([116, -8]);
  }
  path.push([x, z]);
  // 着く所が広くても、途中に崖道があれば三列で通る。後詰の四列目を道肩へ残さない。
  const narrowRoute = Math.min(g.anchor.x, x) <= NARROW.x1 + 6 && Math.max(g.anchor.x, x) >= NARROW.x0 - 6;
  const cols = narrowRoute || x >= 90 ? 3 : 4;
  g.formation = 'column'; g.colW = cols; g.march = false; g.noAI = true;
  // 後列も曲がる道に沿う。直線の持ち場を崖の外に残して先頭を待たせない。
  g.roadColumn = true; g.followColumnRoad = true;
  // 崖道と柵の口では三列、広い谷でも六列まで。人数を増やしても川へ広げない。
  g.yariRanks = Math.ceil(g.initial / (narrowRoute || x >= 90 ? 3 : 6));
  // 11/19 クラウド（田野の持ち主 01:55）：縦隊の後列の持ち場は、道の初めの一区間を後ろへ延ばして並べる。要から次の点への斜めの区間を延ばすと、
  //   坂の段の初め、後ろの手の後列の持ち場が四十五歩後ろの山腹（z=27）へ出て、着けない十人を待って要が二十秒動かなかった。
  //   要の後ろの道の点を頭に一つ足し、後列を道に沿って並べる（行く先と順は変えない）。
  //   要の真横の斜めの区間（-10,-2→3,2 など）を延ばすと山腹へ出るので、七十歩までの道の点を全部足す。少しだけ下がる時（十二歩まで）は足さない。
  //   少しだけ下がる時（十二歩まで・持ち場の付け直し）も列の向きは田野の方のまま（一歩下がるだけで後列が道の北の山腹三十歩へ出た）。
  const west = forward || g.anchor.x - x <= 12;
  const behind = west ? ROAD.filter(([rx]) => rx < g.anchor.x - 4 && rx > g.anchor.x - 70) : ROAD.filter(([rx]) => rx > g.anchor.x + 4 && rx < g.anchor.x + 70).reverse();
  let idx = 1;
  if (behind.length) { path.unshift(...behind.map(([rx, rz]) => [rx, rz])); idx = 1 + behind.length; }
  g.order = 'path'; g.path = path; g.pathIdx = idx; g.focus = null;
  g.onArrive = () => {
    g.order = attackOnArrival ? 'attack' : 'hold'; g.path = null; g.formation = formation;
    g.facing = forward ? Math.PI / 2 : -Math.PI / 2; g.onArrive = null;
    if (attackOnArrival) {
      g.noAI = false; g.guardOn = false; g.frontlineMobilize = true; g.seekRange = 18;
    }
  };
}
function sendColumn(rt, at, phase) {
  const F = rt.flags;
  // 敵の寄せ口は印の六歩先。八歩手前で止めると、互いの間合いに入れない。
  // 崖道では射手を前へ出し、槍はその後ろで待つ。味方で射線をふさがない。
  const narrow = phase === 'narrow';
  // 奥の守兵は百三十四歩の北脇にいる。集合の印で止めず、先手も同じ脇道へ寄せる。
  // 谷道の殿（oi）は本人の組で受ける。先手の槍は十四歩後ろで控え、殿を一息に呑まない（11/18 クラウド k365-26・田野の濃さ）
  roadOrder(F.front, at.x + (phase === 'tano' ? 10 : narrow ? -20 : phase === 'approach' ? -8 : phase === 'saka' ? -4 : phase === 'oi' || phase === 'fence' ? -14 : 0), at.z, 'yari');
  // 11/19 クラウド（田野の持ち主 00:50）：坂の段は先手が印の十四歩手前（四十八歩）で止まり、安倍の衆と斬り合う本人（六十歩）の前に味方0だった。坂では四歩手前まで押し上げる。
  roadOrder(F.tgun, at.x - (narrow ? 8 : 20), at.z, 'line');
  // 後詰の列頭を先手の後列と重ねない。射手と指揮の間にも一隊分の間を取る。
  // 合流の配置は保ち、先手の損耗時は既存の前線支援で後詰が歩いて寄せる。
  // 11/4 jin（AR3・AT3）：総大将の滝川一益は後ろの本陣の床几から動かない。下知は組頭と使番が運ぶ。
  // 屋敷では後詰も西の口から北脇へ入る。三十四歩後ろの柵外に残さない。
  // 11/18 クラウド（田野の持ち主 18:40・⑥終わりの写真）：屋敷の北脇（幅九歩半）に先手と後ろの手の八十人が詰まり、本人と土屋の間に味方の背が八人並んで土屋が見えなかった。
  //   後ろの手は庭の西の口（柵の内）で口を押さえる（journey ⑤「柵の口を押さえる」）。北脇へ入るのは先手だけ。
  let kx = at.x - (phase === 'tano' ? 20 : phase === 'approach' ? 20 : narrow ? 38 : phase === 'oi' ? 42 : 34);
  // 11/19 クラウド（田野の持ち主 04:15）：描かずの数えで坂の段の初めに後ろの手の真ん中（68歩）が持ち場（三十歩）より前にいて、
  //   柵の段の間に本人（九十歩）から離れて三十七歩まで引き返した。坂と柵の段では、前にいる後ろの手を本人の十二歩後ろより後ろへは戻さない。
  if ((phase === 'saka' || phase === 'fence') && F.kawa && rt.player?.u) {
    const c = F.kawa.center(F.kawa._centerProbe), px = rt.player.u.pos.x;
    if (c && Number.isFinite(c.x) && c.x > kx) kx = Math.max(kx, Math.min(c.x, px - 12));
  }
  roadOrder(F.kawa, kx, at.z, 'yari');
}
const fighting = (g) => g && !g.routed && g.units.some(tanoFighter);
// 段の初めに、真ん中が印から lim 歩より後ろの味方の組を駆け足（4.4）に。追い付いたら flowTick が早足へ戻す。
function tanoDashFar(g, x, lim) {
  if (!g || !fighting(g)) return;
  const c = g.center(g._centerProbe);
  if (c && c.x < x - lim) { g.speed = Math.max(g.speed || 2.2, 4.4); g._dash = true; }
}
// 11/18 クラウド（田野の持ち主）：馬を降りた act bot が三回とも「無傷で二十四〜二十八人」（簡単すぎる）。武田の侍は先手と組み合い、
//   本人はその背を突くだけだった。今の段の守兵のうち、本人から十八m 内に兵のいる組を一つだけ本人へ向ける（十二秒まで・次まで十秒あける）。
//   本人の命が半分を切ったら向けない（11/1 iPad の43秒の討死＝群れの全部が本人を狙った形にはしない）。持ち場で待つ組（noAI）は動かさない。
function tanoPressPlayer(rt) {
  const F = rt.flags, me = rt.player?.u, C = F.dp?.cur;
  if (!me?.alive || me.invuln || rt.over || F.ending || !C || rt.t < (F.pressAt || 0)) return;
  F.pressAt = rt.t + 1.5;
  const cur = F.pressG;
  if (cur && !cur.routed && cur.focus === me && rt.t < F.pressEnd && me.hp >= me.maxHp * 0.5) return;
  if (cur) { if (cur.focus === me) cur.focus = null; F.pressG = null; F.pressNext = rt.t + 10; }
  if (rt.t < (F.pressNext || 0) || me.hp < me.maxHp * 0.5) return;
  let best = null, bd = 18;
  for (const g of C.groups || []) {
    if (!g || g.routed || g.focus || g === F.principals) continue;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing || u.noTarget || u.type === 'gun' || u.type === 'bow') continue;
      const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
      // 11/18 14:58 クラウド（田野の持ち主）：構えなしで流すと、受けた傷は前半172・後半（崖道・坂・柵・屋敷）0。後半の守兵は持ち場で待つ組（noAI）で押しの外だった。
      //   持ち場の組も、本人が六m 内へ踏み込んだ時だけ本人へ目を向ける（持ち場からは動かさない＝向けるだけ）。
      if (d < (g.noAI ? 6 : bd) && d < bd) { bd = d; best = g; }
    }
  }
  if (!best) return;
  best.focus = me; best.focusMeFirst = true; F.pressG = best; F.pressEnd = rt.t + 12;
}
// 共通の army_think は三・五歩内の先手を先に狙う。押しの組は本人から八m内の槍・侍だけ、毎回本人へ目を向け直す（田野の側だけ）。
function tanoPressAim(rt) {
  const me = rt.player?.u, g = rt.flags.pressG;
  if (!g || g.routed || g.focus !== me || !me?.alive) return;
  for (const u of g.units) {
    if (!u.alive || u.gone || u.fleeing || u.noTarget || u.type === 'gun' || u.type === 'bow') continue;
    if (Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 8) u.target = me;
  }
}
// 11/19 クラウド（田野の持ち主 06:55）：描かずの数えで殿の段（89秒）、本人の二歩半に立つ殿の二の手の足軽が八歩先の先手だけを狙い、本人へ一度も振らなかった
//   （本人を狙う数0・寄せの枠は0/11）。今の段の守兵の槍・刀は、本人が三歩半の内に立てば本人へ向き直る（遠い本人は追わない・本人の命が半分を切ったら向けない）。
function tanoNearAim(rt) {
  const F = rt.flags, me = rt.player?.u, C = F.dp?.cur;
  if (!me?.alive || me.invuln || me.noTarget || rt.over || F.ending || !C || me.hp < me.maxHp * 0.5 || rt.t < (F.nearAimAt || 0)) return;
  F.nearAimAt = rt.t + 0.5;
  for (const g of (F.k652m === 'on' || F.k652m === 'done' ? rt.army.groups : C.groups || [])) {
    if (!g || g.team === 0 || g.routed || g === F.principals) continue;
    for (const u of g.units) {
      if (!tanoFighter(u) || u.target === me || u.type === 'gun' && !u.sidearm || u.type === 'bow' && !u.sidearm) continue;
      if (Math.abs(u.pos.y - me.pos.y) > 1.8 || Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) > 3.5) continue;
      const t = u.target;
      if (t?.alive && Math.hypot(t.pos.x - u.pos.x, t.pos.z - u.pos.z) < 2) continue;   // 目の前で組み合う相手は放さない
      u.target = me; u.watch = null; u.moveTo = null;
    }
  }
}

// 下知の切り替わりで一度だけ鳴らす。札の「敵を退けよ」を退却と取り違えない。
// 合成済みの合図と声を使い回し、音の出どころを実際の組に合わせる。
function tanoSignal(rt, kind, group, cue, task = 'main') {
  rt.army.playFar('sig_' + kind, group.anchor, 0.9);
  const o = rt.objectives.find((o) => o.id === task);
  if (o) { o.cue = cue; o.cueT = rt.t; }
  if (kind !== 'kakari') return;
  const current = rt.flags.dp.cur;
  rt.after(2.2, () => {
    if (rt.over || rt.flags.ending || !rt.player.u.alive || rt.flags.dp.cur !== current || !fighting(group)) return;
    rt.army.play('toki', group.anchor, 0.8);
  });
}

// 生きて戦える兵だけを比べる。父子・柵・使番は優勢の数に入れない。
function tanoAdvantage(rt) {
  let ally = 0, enemy = 0;
  for (const u of rt.army.units) {
    if (!u.alive || u.fleeing || u.woundOut || u.noTarget || u.isStruct || u.civ || u.group?.civ || u.type === 'porter' || u.type === 'dummy') continue;
    if (u.team === 0) ally++; else enemy++;
  }
  return ally > 0 && ally >= enemy;
}
// 川筋の筋・岸石・早春の草は各一描画。作る時だけ形と材質を用意する。
function tanoRiver(rt, stream) {
  const surface = stream.surface;
  if (!surface || !stream.mesh) return;
  // 11/3 点付け（田野72：水面が平らで絵のような川）：映りを殺した一色の青緑をやめ、空の映りとさざ波を残す。
  // 手本（docs/battle_refs/tano.md）の日川は岩の谷川。瀬の白い泡と川中の岩を足し、深い淵との明暗を付ける。
  stream.mesh.material.color.setHex(0x4f6f66);
  stream.mesh.material.opacity = 0.9;
  stream.mesh.material.envMapIntensity = 0.85;
  const count = Math.floor((surface.length / 3 - 1) / 3);
  const flowGeo = new THREE.PlaneGeometry(0.1, 1.8); flowGeo.rotateX(-Math.PI / 2);
  const stoneGeo = rockShape(0.5, true);
  const grassGeo = rockTuftShape();
  const flow = new THREE.InstancedMesh(flowGeo, new THREE.MeshBasicMaterial({ color: 0x83bab0, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }), count);
  // 12/12 クラウド 田野の持ち主（重さ）：川岸の石と瀬の岩は同じ形・同じ材質なので一つの描きにまとめる（岸の石の後ろに瀬の岩を足す。前は二つの描き）
  const riffles = Math.ceil(count / 3);
  const stones = new THREE.InstancedMesh(stoneGeo, new THREE.MeshLambertMaterial({ vertexColors: true }), count * 2 + riffles);
  stones.count = count * 2;
  const grass = new THREE.InstancedMesh(grassGeo, new THREE.MeshLambertMaterial({ color: 0x697047, side: THREE.DoubleSide }), count * 2);
  const shape = new THREE.Object3D(), stoneTint = new THREE.Color();
  for (let k = 0; k < count; k++) {
    const i = k * 9, dx = surface[i + 3] - surface[i], dz = surface[i + 4] - surface[i + 1];
    const len = Math.hypot(dx, dz) || 1, nx = -dz / len, nz = dx / len;
    const x = (surface[i] + surface[i + 3]) / 2, z = (surface[i + 1] + surface[i + 4]) / 2;
    const y = (surface[i + 2] + surface[i + 5]) / 2;
    const offset = Math.sin(k * 2.4) * stream.w * 0.6;
    shape.position.set(x + nx * offset, y + 0.035, z + nz * offset);
    shape.rotation.set(0, Math.atan2(dx, dz), 0); shape.scale.set(1, 1, 1); shape.updateMatrix(); flow.setMatrixAt(k, shape.matrix);
    for (let side = 0; side < 2; side++) {
      const sign = side ? 1 : -1, at = k * 2 + side;
      const bx = x + nx * sign * (stream.w + 0.65), bz = z + nz * sign * (stream.w + 0.65);
      shape.position.set(bx, rt.world.heightAt(bx, bz) - 0.06, bz);
      // 12/05 10:50 UTC クラウド 田野の持ち主（⑥写真 段2：日川の岸に同じ大きさの暗い楕円が等間隔に並び、泥の穴に見えた）
      //   ＝平たく埋まった岩の苔色の頭だけが出ていた。大きさと高さをばらし、乾いた川石の灰白に明るめる（形・描く回数は同じ）。
      const rr = 0.5 + 0.5 * Math.sin(at * 2.9 + 1.3);
      shape.rotation.set(0.2 + rr * 0.25, k * 1.7, 0.1); shape.scale.set(0.75 + rr * 0.7, 0.6 + rr * 0.45, 0.6 + rr * 0.45); shape.updateMatrix(); stones.setMatrixAt(at, shape.matrix);
      stones.setColorAt(at, stoneTint.setRGB(1.55 + rr * 0.25, 1.5 + rr * 0.25, 1.42 + rr * 0.22));
      const gx = bx + nx * sign * 0.8, gz = bz + nz * sign * 0.8;
      shape.position.set(gx, rt.world.heightAt(gx, gz), gz);
      shape.rotation.set(0, k, 0); shape.scale.set(1, 0.7 + (k % 3) * 0.15, 1); shape.updateMatrix(); grass.setMatrixAt(at, shape.matrix);
    }
  }
  flow.renderOrder = 1;
  groundRocks(rt.world, stones, 0.5);
  rt.scene.add(flow, stones);   // 10/24：草は作らない
  // 瀬：三つに一つの区切りに川中の岩を一つ置き、その下手に白い泡の帯。泡の濃さは update で揺らす（形は作る時だけ）。
  const white = new THREE.Color(1, 1, 1);
  const foamGeo = new THREE.CircleGeometry(1, 10); foamGeo.rotateX(-Math.PI / 2);
  const foam = new THREE.InstancedMesh(foamGeo, new THREE.MeshBasicMaterial({ color: 0xe8efea, transparent: true, opacity: 0.62, depthWrite: false }), riffles * 2);
  let r = 0, f = 0;
  for (let k = 1; k < count; k += 3) {
    const i = k * 9, dx = surface[i + 3] - surface[i], dz = surface[i + 4] - surface[i + 1];
    const len = Math.hypot(dx, dz) || 1, ux = dx / len, uz = dz / len, nx = -uz, nz = ux;
    const off = Math.sin(k * 1.3) * stream.w * 0.45;
    const x = surface[i] + nx * off, z = surface[i + 1] + nz * off, y = surface[i + 2];
    shape.position.set(x, y - 0.15, z); shape.rotation.set(0.3, k * 0.9, 0.2);
    shape.scale.set(1.1 + (k % 4) * 0.25, 0.75, 0.9); shape.updateMatrix(); stones.setMatrixAt(count * 2 + r, shape.matrix); stones.setColorAt(count * 2 + r, white); r++;
    for (let j = 0; j < 2; j++) {
      const a = 1.1 + j * 1.6, side = (j ? -1 : 1) * 0.5;
      shape.position.set(x + ux * a + nx * side, y + 0.05 + j * 0.01, z + uz * a + nz * side);
      shape.rotation.set(0, Math.atan2(ux, uz), 0); shape.scale.set(stream.w * (0.5 + j * 0.25), 1, 1.4 + j * 0.8);
      shape.updateMatrix(); foam.setMatrixAt(f++, shape.matrix);
    }
  }
  stones.count = count * 2 + r; foam.count = f; foam.renderOrder = 2;
  stones.instanceMatrix.needsUpdate = true; if (stones.instanceColor) stones.instanceColor.needsUpdate = true; stones.computeBoundingSphere();
  rt.scene.add(foam);
  if (!F18OLD()) cullBundle(rt.world, stones);   // 12/04 F18：日川の川石（川の全長）と瀬の岩を見える石だけ送る（間引かない）
  TANO_FOAM.set(rt, foam.material);
}
const TANO_FOAM = new WeakMap();
// 12/04 F18：?apx の f18old=1 で直す前の送り方（雪・岩・川石を全部送る）に戻して前後を比べる
const F18OLD = () => typeof window !== 'undefined' && !!window.__apx?.f18old;

// 北の山から谷道を横切って日川へ落ちる細い沢。谷を東へ進む視点の正面に、流れる水を見せる。
// 浅い流れでも飛び石の上では歩みを落とす。形と材質は作る時に一度だけ（三描画）。
function tanoBrook(rt) {
  const W = rt.world, N = BROOK.length - 1;
  // 描く三角形の上に載せる。歩く高さの補間だけでは凸の所で水が土に沈む。
  const gy = (x, z) => Math.max(W.heightAt(x, z), drawGroundAt(W, x, z));
  const pts = BROOK;
  const pos = new Float32Array((N + 1) * 6), uv = new Float32Array((N + 1) * 4), col = new Float32Array((N + 1) * 6), idx = [];
  // 流れの芯は深い緑の暗い水、浅い縁は川底の石が透ける灰緑（日川の本流と同じ色の幅）。
  // 午前の空を映して灰青の帯に見えた（10/28）。芯は雪解けの暗い緑、縁は濡れた川底の石の色へ一段沈める。
  const deepC = new THREE.Color(0x1d2b25), shallowC = new THREE.Color(0x48523f);
  const banks = [];
  for (let i = 0; i <= N; i++) {
    const [x, z] = pts[i], [ax, az] = pts[Math.max(0, i - 1)], [bx, bz] = pts[Math.min(N, i + 1)];
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz) || 1, nx = -dz / len, nz = dx / len;
    const w = brookWidth(i);
    for (let s = 0; s < 2; s++) {
      const sg = s ? 1 : -1, px = x + nx * sg * w, pz = z + nz * sg * w;
      pos.set([px, Math.min(gy(px, pz), gy(x, z)) + 0.12, pz], (i * 2 + s) * 3);
      uv.set([s, i / 4], (i * 2 + s) * 2);
      const cc = (i + s) % 3 === 0 ? shallowC : deepC;
      col.set([cc.r, cc.g, cc.b], (i * 2 + s) * 3);
      banks.push([x + nx * sg * (w + 0.5), z + nz * sg * (w + 0.5), i * 2 + s]);
    }
    if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  // 本流（buildStream）と同じ波の作りで、流れの向きに動く細波と川筋の明暗を付ける（空色の平たい板に見えていた。10/28 点付け）。
  // 空の映りが強く、沢が空色の板に見えた（10/28）。照りを抑え、暗い緑の芯と灰緑の縁が読める水に。
  // 12/05 クラウド 田野の持ち主（台帳 ⑥写真の続き「段2の白い半透けの帯」）：rippleWater が粗さを 0.08・映りを 1 へ上書きし、
  //   飛び石の沢が午前の白い空を鏡のように映して、谷道を横切る雪の帯に見えた。浅い山の沢は空より川底の石と泥の色が勝つ。
  //   作った後に照りを戻し（粗さ 0.32・映り 0.3）、軽い材質の空の足しも空の色の半分に（描く回数・形は同じ）。
  const brookSky = W.hemi?.color ? W.hemi.color.clone().multiplyScalar(0.45) : new THREE.Color(0x323a3d);
  const brookMat = rippleWater(liteMat({ color: 0xffffff, vertexColors: true, roughness: 0.5, metalness: 0, envMapIntensity: 0.2 }), 0.127, 0.992, 2.6, brookSky);
  if (brookMat.isMeshStandardMaterial) { brookMat.roughness = 0.32; brookMat.envMapIntensity = 0.3; }
  const water = new THREE.Mesh(geo, brookMat);
  water.renderOrder = 1;
  // 白い瀬の筋。流れの向きに細長く、所々にだけ置く。
  const foamGeo = new THREE.PlaneGeometry(0.22, 1.1); foamGeo.rotateX(-Math.PI / 2);
  // 太い白い短冊が道の白線に見えた（10/28）。細く淡くし、石に当たる所（三つに一つ）だけに。
  const foam = new THREE.InstancedMesh(foamGeo, new THREE.MeshBasicMaterial({ color: 0xc8cfc8, transparent: true, opacity: 0.2, depthWrite: false }), N);
  const shape = new THREE.Object3D();
  for (let i = 0; i < N; i++) {
    const [x, z] = pts[i], [bx, bz] = pts[i + 1], o = Math.sin(i * 2.3) * 0.4;
    const mx = (x + bx) / 2 + o, mz = (z + bz) / 2;
    shape.position.set(mx, gy(mx, mz) + 0.16, mz);
    shape.rotation.set(0, Math.atan2(bx - x, bz - z), 0);
    const k = 0.5 + 0.5 * Math.sin(i * 1.7);
    const on = i % 3 === 0 ? 1 : 0;
    shape.scale.set((0.35 + k * 0.5) * on, 1, (0.25 + k * 0.6 * (0.5 + 0.5 * Math.sin(i * 4.1))) * on); shape.updateMatrix(); foam.setMatrixAt(i, shape.matrix);
  }
  foam.renderOrder = 2;
  // 岸の濡れた石。両岸に一つおき。
  const stones = new THREE.InstancedMesh(rockShape(0.45, true), new THREE.MeshLambertMaterial({ vertexColors: true }), banks.length);
  // 12/05 15:00 UTC クラウド 田野の持ち主（⑥写真 act bot 描く 1430_2 段2：谷道を横切る沢の両岸に、同じ暗い楕円が並び泥の穴に見えた）
  //   ＝日川の岸（10:50 の直し）と同じく、平たく埋まった石の苔色の頭だけが出ていた。高さをばらして頭を出し、乾いた沢石の灰白へ明るめる（形・描く回数は同じ）。
  const brookTint = new THREE.Color();
  // 12/05 16:10 UTC クラウド 田野の持ち主（直した後の写真 snap brook2：岸の石が同じ大きさで両岸に等間隔に並び、数珠か土嚢の列に見えた）
  //   → 本物の沢の岸は大石が所々・間に小石が寄る。並びを前後左右に崩し、大（一割半）・中・小（四割半）に分け、色の明るさもばらす（数・描く回数は同じ）。
  const hsh = (a) => { const v = Math.sin(a * 12.9898) * 43758.5453; return v - Math.floor(v); };
  banks.forEach(([x, z, k], i) => {
    const r = 0.5 + 0.5 * Math.sin(k * 3.7), h1 = hsh(k + 1.3), h2 = hsh(k * 2.1 + 7.7), h3 = hsh(k * 3.3 + 2.9);
    const sz = h1 < 0.15 ? 1.35 + h2 * 0.45 : h1 < 0.55 ? 0.8 + h2 * 0.3 : 0.32 + h2 * 0.22;
    const px = x + (h2 - 0.5) * 0.9, pz = z + (h3 - 0.5) * 0.9;
    shape.position.set(px, W.heightAt(px, pz) - 0.02 + r * 0.06 * sz, pz);
    shape.rotation.set(0.2 + r * 0.25, k * 1.3 + h3 * 2, 0.1); shape.scale.set((0.6 + r * 0.8) * sz, (0.55 + r * 0.45) * sz, (0.5 + r * 0.6) * sz);
    shape.updateMatrix(); stones.setMatrixAt(i, shape.matrix);
    const lt = 1.3 + h3 * 0.6;
    stones.setColorAt(i, brookTint.setRGB(lt + r * 0.2, lt * 0.97 + r * 0.2, lt * 0.92 + r * 0.18));
  });
  groundRocks(W, stones, 0.45);
  rt.scene.add(water, foam, stones);
  if (!F18OLD()) cullBundle(W, stones);   // 12/04 F18：沢の岸の石も同じ
}

// 早春の木を立体の幹・細枝の束で置く。この戦だけの軽い林（二描画）。
// 形・材質・変換用の道具は作る時に共有し、毎コマの処理を増やさない。
function tanoWoods(rt) {
  const W = rt.world, total = 190;
  const bark = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.45, 1, 1, 5), new THREE.MeshLambertMaterial({ color: 0x504537 }), total * 26);
  // 12/04 K736：指より細い枝先（半径 5cm 未満）は三面・蓋なしの形で描く（一本 20→6 三角。色・置き場・本数は同じ）
  const OLD = typeof window !== 'undefined' && window.__apx?.oldcells;   // 測り用：前の通り（全部を五面・蓋つきの一束）
  const twig = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.45, 1, 1, 3, 1, true), bark.material, total * 18);
  let ti = 0;
  const rocks = new THREE.InstancedMesh(rockShape(1, true), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 144);
  const shape = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
  let seed = 15823, bi = 0, ri = 0;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const branch = (x, y, z, dx, dy, dz, radius) => {
    dir.set(dx, dy, dz);
    const length = dir.length();
    shape.position.set(x + dx / 2, y + dy / 2, z + dz / 2);
    shape.quaternion.setFromUnitVectors(up, dir.multiplyScalar(1 / length));
    shape.scale.set(radius, length, radius); shape.updateMatrix();
    if (!OLD && radius < 0.05 && ti < twig.instanceMatrix.count) twig.setMatrixAt(ti++, shape.matrix); else bark.setMatrixAt(bi++, shape.matrix);
  };
  const limit = Math.min(220, W.half - 8);
  for (let i = 0, tries = 0; i < total && tries < total * 12; tries++) {
    let x = (random() * 2 - 1) * limit, z = (random() * 2 - 1) * limit;
    // 三分の二は通る谷の山側へ配る。本数を増やさず、近い切岸の裸木を残す。
    if (i % 3 !== 2) {
      const k = Math.floor(random() * (ROAD.length - 1)), t = random();
      x = ROAD[k][0] + (ROAD[k + 1][0] - ROAD[k][0]) * t;
      z = ROAD[k][1] + (ROAD[k + 1][1] - ROAD[k][1]) * t + (random() < 0.6 ? -1 : 1) * (14 + random() * 28);   // 谷の両側の山肌へ（10/28）
    }
    if (roadDistance(x, z) < 16 || peopleDistance(x, z) < 12 || distToPolyline(x, z, RIVER) < 9 || Math.hypot(x - TANO.x, z - TANO.z) < 30) continue;
    // 疎らな所と枝の重なる所を作り、一本ずつ同じ間隔に見せない。
    if (random() > 0.55 + 0.35 * Math.sin(x * 0.08 + Math.cos(z * 0.06) * 2)) continue;
    const y = W.heightAt(x, z), h = 5 + random() * 5, a = random() * Math.PI * 2;
    const lean = 0.25 + random() * 1.2;
    const dx = Math.cos(a) * lean, dz = Math.sin(a) * lean;
    branch(x, y - 0.2, z, dx, h * 0.6 + 0.2, dz, 0.3 + random() * 0.12);
    branch(x + dx, y + h * 0.6, z + dz, -dx * 0.4, h * (0.16 + random() * 0.24), dz * 0.3, 0.13);
    const limbs = 3 + Math.floor(random() * 2);
    for (let k = 0; k < limbs; k++) {
      const angle = a + k * 2.1 + random() * 0.9, reach = 0.8 + random() * 2.2;
      const by = h * (0.3 + random() * 0.28), trunk = by / (h * 0.6);
      const ox = x + dx * trunk, oz = z + dz * trunk;
      const bx = Math.cos(angle) * reach, bz = Math.sin(angle) * reach;
      branch(ox, y + by, oz, bx, 1.2, bz, 0.09);
      const twigs = 2;
      for (let j = 0; j < twigs; j++) {
        const turn = angle + (j ? 0.8 : -0.7);
        const tx = Math.cos(turn) * 0.9, tz = Math.sin(turn) * 0.9, ty = 0.8 + random() * 0.6;
        branch(ox + bx * 0.7, y + by + 0.84, oz + bz * 0.7, tx, ty, tz, 0.045);
        // 葉の平たい黒い塊を付けず、枝先をもう一度分けて裸木の輪郭を作る。
        branch(ox + bx * 0.7 + tx * 0.65, y + by + 0.84 + ty * 0.65, oz + bz * 0.7 + tz * 0.65,
          Math.cos(turn + 0.9) * 0.65, 0.55, Math.sin(turn + 0.9) * 0.65, 0.025);
      }
    }
    if (ri < 80) {
      shape.position.set(x + 1.6, W.heightAt(x + 1.6, z) - 0.2, z);
      shape.rotation.set(random(), a, random()); shape.scale.set(0.7 + random() * 1.4, 0.5 + random(), 0.8 + random());
      shape.updateMatrix(); rocks.setMatrixAt(ri++, shape.matrix);
    }
    i++;
  }
  // 露岩は切岸の割れ目に疎らに置く。等間隔の二列を作らず、道と川を空ける。
  // 大小・厚み・傾きを設営時だけ変え、既存の岩の一描画にまとめる。
  for (let i = 0; i < 32; i++) {
    const x = -130 + random() * 280;
    let roadZ = 0;
    for (let j = 1; j < ROAD.length; j++) {
      if (x <= ROAD[j][0]) {
        const a = ROAD[j - 1], b = ROAD[j];
        roadZ = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); break;
      }
    }
    const z = roadZ - (x > NARROW.x0 && x < NARROW.x1 ? 10 : 19) - random() * 16;
    // 道肩の露岩を山ほどの黒い塊にしない。形・本数・接地の処理は共用する。
    const size = 0.8 + random() * random() * 2.1;
    shape.position.set(x, W.heightAt(x, z) - 0.25 - size * 0.18, z);
    shape.rotation.set((random() - 0.5) * 0.7, random() * Math.PI * 2, (random() - 0.5) * 0.5);
    shape.scale.set(size * (1.5 + random() * 0.8), size * (0.5 + random() * 0.5), size * (0.8 + random() * 0.5));
    shape.updateMatrix(); rocks.setMatrixAt(ri++, shape.matrix);
  }
  // 既存の家の軒下に薪、戸口の前に不ぞろいな踏み石。共有の二描画へまとめる。
  // 屋敷の戦う床や当たりを増やさず、暮らしの残る山里にする。
  for (const [hx, hz, hw, hd, angle] of [[128, 0, 7, 5, .2], [86, -47, 5, 4, 0], [150, -47, 5, 4, 0], [-108, -19, 4.8, 3.6, .15], [-18, -20, 4.8, 3.6, -.2]]) {
    const cs = Math.cos(angle), sn = Math.sin(angle);
    for (let row = 0; row < 3; row++) for (let col = 0; col < 4 - row; col++) {
      const lx = hw / 2 + .22 + col * .18, lz = -.65;
      const x = hx + lx * cs + lz * sn, z = hz - lx * sn + lz * cs;
      branch(x, W.heightAt(x, z) + .12 + row * .18, z, sn * 1.25, .025, cs * 1.25, .105);
    }
    for (let k = 0; k < 4; k++) {
      const x = hx + sn * (hd / 2 + .35 + k * .55), z = hz + cs * (hd / 2 + .35 + k * .55);
      shape.position.set(x, W.heightAt(x, z) + .025, z);
      shape.rotation.set(0, angle + random() * .3, 0); shape.scale.set(.65, .13, .45);
      shape.updateMatrix(); rocks.setMatrixAt(ri++, shape.matrix);
    }
  }
  for (const [mesh, count] of [[bark, bi], [twig, ti], [rocks, ri]]) {
    mesh.count = count; mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere();
  }
  groundRocks(W, rocks);
  rt.scene.add(bark, rocks); if (ti) rt.scene.add(twig);
  if (!F18OLD()) cullBundle(W, rocks);   // 12/04 F18：岩 132個（両面）を画面の外まで全部送っていた → 見える岩だけ詰めて送る（間引かない）
}

// 山側の棚に茅葺き・土壁の百姓家の家並み、日陰の斜面に残雪の斑、背の山肌に常緑の杉の木立。
// 家の数と位置は推定の補景。当たりは小さな箱だけで、民の発生（civilianSite）は足さない。
// 雪と杉はそれぞれ一つの描画にまとめ、設営時だけ置く。兵・毎コマの処理は増やさない。
function tanoHamlet(...a) { return drainSteps(tanoHamletK(...a)); }
function* tanoHamletK(rt) {
  const W = rt.world;
  // 既にある山側の三軒（86・116・150）の間と端を埋め、細道の北の棚に家並みを作る。細道（z=-38）は空ける。
  for (const [x, z, w, d, rot, wall] of [[72, -44, 5, 4, .15, 0x9a876c], [101, -46, 5.6, 4.2, -.08, 0x8f7c62],
    [133, -47, 5.2, 4, .12, 0xa08c70], [166, -45, 5.6, 4.2, -.1, 0x94816a],
    // 始めの視点（東向き）の正面に里の家並みが入るよう、谷道の南の川沿いの平らな所にも三軒（道と川は空ける）。
    // 11/19 08:55 クラウド持ち主（⑥40秒の残り③：右端の家の壁が黒い）：日は南南東から当たり、この三軒は日陰の北の壁を谷道へ向ける。
    //   甲斐の土壁の明るい黄土に上げ、陰でも黒い板に見せない（光・影・形は変えない）。
    [-46, 14, 5.2, 4.2, .2, 0xb8a582], [-24, 14, 5.6, 4.4, -.15, 0xbcaa88], [-2, 14, 5, 4, .1, 0xb4a07e]]) {
    // 11/3 点付け（田野72：右の家が画面をふさぐ）：柵の口の南の三軒（x 78〜111）は柵の斬り合いでカメラの前に入ったので置かない。谷道の三軒は二歩南へ。
    yield 1; rt.scene.add(hut(W, x, z, w, d, rot, { h: 2.6, wall, groundedHome: true }));
  }
  let seed = 40211;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const D = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), q = new THREE.Quaternion();
  const lim = W.half - 4;
  // 残雪：北向きの斜面と川向こうの山裾の日陰に、薄く平たい斑。地面の傾きへ沿わせる。
  // 11/8 critic60 田野 24：残雪が真っ白な平らな板に見えた。縁を不ぞろいに欠き（形の頂点を揺らす）、一つずつ泥と枯草の混じる灰白へ
  yield 1; const snowGeo = new THREE.SphereGeometry(1, 14, 4, 0, Math.PI * 2, 0, Math.PI / 2);
  { const P = snowGeo.attributes.position; for (let i = 0; i < P.count; i++) { yield 1; const x = P.getX(i), z = P.getZ(i), a = Math.atan2(z, x), k = 0.72 + 0.28 * Math.abs(Math.sin(a * 3.1 + 1.3) * Math.cos(a * 5.3)); P.setX(i, x * k); P.setZ(i, z * k); } snowGeo.computeVertexNormals(); }
  // 中心の傾きだけでは縁が谷の凹凸から浮く。設営時に各頂点を地面へ沿わせ、一描画へまとめる。
  const snowPoints = snowGeo.attributes.position, snowIndex = snowGeo.index;
  const snowPositions = new Float32Array(260 * snowPoints.count * 3);
  const snowColors = new Float32Array(snowPositions.length);
  yield 1; const snowIndices = new Uint16Array(260 * snowIndex.count);
  const snowVertex = new THREE.Vector3();
  const snowCol = new THREE.Color();
  let si = 0;
  const laySnow = () => {
    D.updateMatrix();
    snowCol.setHex(0xc8cbc6).multiplyScalar(0.86 + random() * 0.16);
    const base = si * snowPoints.count;
    for (let j = 0; j < snowPoints.count; j++) {
      snowVertex.fromBufferAttribute(snowPoints, j).applyMatrix4(D.matrix);
      const ground = drawGroundAt(W, snowVertex.x, snowVertex.z);
      snowVertex.y = (Number.isFinite(ground) ? ground : W.heightAt(snowVertex.x, snowVertex.z)) +
        0.015 + Math.max(0, snowPoints.getY(j)) * D.scale.y;
      snowVertex.toArray(snowPositions, (base + j) * 3);
      snowCol.toArray(snowColors, (base + j) * 3);
    }
    for (let j = 0; j < snowIndex.count; j++) snowIndices[si * snowIndex.count + j] = base + snowIndex.getX(j);
    si++;
  };
  yield 1; for (let t = 0; t < 2000 && si < 170; t++) {
    // 半分は里の背の天目山の裾（北の山肌）へ。
    yield 1; const back = t % 2 === 0, x = back ? 50 + random() * (lim - 50) : (random() * 2 - 1) * lim, z = back ? -42 - random() * (lim - 42) : (random() * 2 - 1) * lim;
    if (roadDistance(x, z) < 12 || peopleDistance(x, z) < 8 || distToPolyline(x, z, RIVER) < 6 || Math.hypot(x - TANO.x, z - TANO.z) < 30) continue;
    const y = W.heightAt(x, z), gx = W.heightAt(x + 1, z) - W.heightAt(x - 1, z), gz = W.heightAt(x, z + 1) - W.heightAt(x, z - 1);
    // 日の当たる南向き（z の負へ下る面）は解ける。谷の南の山裾（北を向く面）と高い所に多く残す。
    if (gz < -0.3 && y < 30 || random() > 0.35 + 0.5 * Math.sin(x * 0.05 + Math.cos(z * 0.07) * 2) ** 2) continue;
    n.set(-gx / 2, 1, -gz / 2).normalize(); q.setFromUnitVectors(up, n);
    // 薄すぎて斜面の描く地面に沈み、雪が見えなかった（10/29）。描く地面の上へ、厚みを持たせる。
    D.position.set(x, Math.max(y, drawGroundAt(W, x, z)) - 0.1, z); D.quaternion.copy(q); D.rotateY(random() * Math.PI);
    const r = 1 + random() * 2.4; D.scale.set(r * (1 + random()), 0.2 + random() * 0.1, r);
    laySnow();
  }
  // 始めの谷道（東向き）の前に見える斜面にも残雪。左の山の北陰と、川向こうの山裾の高みに斑を寄せる（25秒の画面に雪が写らなかった。10/29）。
  yield 1; for (let t = 0; t < 3000 && si < 260; t++) {
    yield 1; const left = t % 3 !== 0, x = -60 + random() * 180, z = left ? -14 - random() * 90 : 28 + random() * 30;
    if (roadDistance(x, z) < 10 || peopleDistance(x, z) < 6 || distToPolyline(x, z, RIVER) < 5 || Math.hypot(x - TANO.x, z - TANO.z) < 20) continue;
    // 描く三角形の上に載せる（歩く高さの補間だけでは斜面の凸で雪が土に沈む）。
    const y = Math.max(W.heightAt(x, z), drawGroundAt(W, x, z));
    if (y < 6 || random() > 0.45 + 0.5 * Math.sin(x * 0.07 + Math.cos(z * 0.09) * 2) ** 2) continue;
    const gx = W.heightAt(x + 1, z) - W.heightAt(x - 1, z), gz = W.heightAt(x, z + 1) - W.heightAt(x, z - 1);
    n.set(-gx / 2, 1, -gz / 2).normalize(); q.setFromUnitVectors(up, n);
    D.position.set(x, y - 0.1, z); D.quaternion.copy(q); D.rotateY(random() * Math.PI);
    const r = 1.6 + random() * 2.8; D.scale.set(r * (1 + random() * 0.8), 0.22 + random() * 0.12, r);
    laySnow();
  }
  yield 1; const snowSurface = new THREE.BufferGeometry();
  snowSurface.setAttribute('position', new THREE.BufferAttribute(snowPositions.subarray(0, si * snowPoints.count * 3), 3));
  snowSurface.setAttribute('color', new THREE.BufferAttribute(snowColors.subarray(0, si * snowPoints.count * 3), 3));
  snowSurface.setIndex(new THREE.BufferAttribute(snowIndices.subarray(0, si * snowIndex.count), 1));
  snowSurface.computeVertexNormals(); snowSurface.computeBoundingSphere(); yield 1; snowGeo.dispose();
  const snow = new THREE.Mesh(snowSurface, new THREE.MeshLambertMaterial({ vertexColors: true }));
  snow.receiveShadow = true;
  // 背の山の杉：道から離れた高い山肌に、群れと疎らな所を作って置く。
  // 一つの滑らかな円錐は、写真と並べると玩具の木に見えた（10/29 15:10 採点：背の山の杉）。
  // 通し確認で残った円錐の段を、共通の杉の葉を使う枝房へ替える。
  // 四段・各三房を折り、従来と同じ四十八面で奥行きと枝先の隙間を作る。
  const tiers = [];
  for (let k = 0; k < 4; k++) {
    yield 1; const r = 1 - k * 0.22, h = 0.45 - k * 0.04;
    for (let j = 0; j < 3; j++) {
      const a = k * 2.39996 + j * Math.PI * 2 / 3;
      const tier = new THREE.PlaneGeometry(r * 1.65, h, 2, 1);
      const p = tier.attributes.position;
      for (let i = 0; i < p.count; i++) {
        // 中央を折り出し、横からも葉房の厚みが読めるようにする。
        p.setZ(i, Math.abs(p.getX(i)) * 0.22);
      }
      tier.rotateX(0.65 + 0.15 * Math.sin(a + k));
      tier.rotateY(a);
      tier.translate(Math.sin(a) * r * 0.28, -0.3 + k * 0.22 + 0.04 * Math.sin(a * 1.7), Math.cos(a) * r * 0.28);
      tiers.push(tier);
    }
  }
  yield 1; const sugiGeo = mergeGeometries(tiers); sugiGeo.computeVertexNormals();
  // 日の当たる面が深い緑に見えるよう、葉に弱い自己の明るみを足す（暗い谷でも黒い影にしない。10/29 採点）。
  // 谷から見上げても枝の裏が消えないよう、底板を持たない葉房の両面を描く。
  const cones = new THREE.InstancedMesh(sugiGeo, new THREE.MeshLambertMaterial({ map: leafTex('cedar'), alphaTest: 0.42, color: 0xffffff, emissive: 0x0e1a0c, side: THREE.DoubleSide }), 1450);
  const leaf = new THREE.Color(), leafA = new THREE.Color(0x4a6a38), leafB = new THREE.Color(0x66804a); // 逆光でも黒い切り紙にしない（10/29 撮り）
  yield 1; const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.7, 1, 5, 1, !(typeof window !== 'undefined' && window.__apx?.oldcells)), new THREE.MeshLambertMaterial({ color: 0x7a4128 }), 1450);   // 12/04 K736：底（土の中）と上（葉の下）の見えない蓋は描かない // 杉の赤茶の幹
  let ci = 0;
  for (let t = 0; t < 6000 && ci < 520; t++) {
    // 三分の一は里の背の山肌（北の天目山へ続く斜面）へ寄せる。
    yield 1; const back = t % 3 === 0, x = back ? 40 + random() * (lim - 40) : (random() * 2 - 1) * lim, z = back ? -54 - random() * (lim - 54) : (random() * 2 - 1) * lim;
    const y = W.heightAt(x, z);
    if (y < 16 || roadDistance(x, z) < 34 || peopleDistance(x, z) < 20 || Math.hypot(x - TANO.x, z - TANO.z) < 40) continue;
    if (Math.sin(x * 0.045 + Math.sin(z * 0.03) * 2.5) * Math.cos(z * 0.05 - x * 0.012) < (back ? -0.25 : 0.05) + random() * 0.25) continue;
    const h = 9 + random() * 8, wd = h * (0.24 + random() * 0.06);
    D.quaternion.identity(); D.rotation.set((random() - 0.5) * 0.08, random() * 6.28, (random() - 0.5) * 0.08);
    D.position.set(x, y + 1.5 + h * 0.55, z); D.scale.set(wd, h * 0.9, wd); D.updateMatrix(); cones.setMatrixAt(ci, D.matrix); cones.setColorAt(ci, leaf.copy(leafA).lerp(leafB, random()).multiplyScalar(0.75 + random() * 0.4));
    D.position.set(x, y + 1.0, z); D.scale.set(0.35, 3, 0.35); D.updateMatrix(); trunks.setMatrixAt(ci, D.matrix);
    ci++;
  }
  // 谷道の正面に立つ北の山（x -60〜170・z -18〜北の端）の山肌にも杉の木立。始めの視点で裸の灰色の斜面に見えた（10/29）。
  // 正面の山肌は採点の画面でまだ裸に見えた（10/29 15:10）。本数を足し、間引きを緩める。
  yield 1; for (let t = 0; t < 14000 && ci < 1300; t++) {
    yield 1; const x = -60 + random() * 230, z = -18 - random() * (lim - 18), y = W.heightAt(x, z);
    if (y < 12 || roadDistance(x, z) < 16 || peopleDistance(x, z) < 10 || Math.hypot(x - TANO.x, z - TANO.z) < 30) continue;
    if (Math.sin(x * 0.06 + Math.sin(z * 0.04) * 2.2) * Math.cos(z * 0.07 - x * 0.015) < -0.55 + random() * 0.3) continue;
    const h = 8 + random() * 8, wd = h * (0.24 + random() * 0.06);
    D.quaternion.identity(); D.rotation.set((random() - 0.5) * 0.08, random() * 6.28, (random() - 0.5) * 0.08);
    D.position.set(x, y + 1.5 + h * 0.55, z); D.scale.set(wd, h * 0.9, wd); D.updateMatrix(); cones.setMatrixAt(ci, D.matrix); cones.setColorAt(ci, leaf.copy(leafA).lerp(leafB, random()).multiplyScalar(0.75 + random() * 0.4));
    D.position.set(x, y + 1.0, z); D.scale.set(0.35, 3, 0.35); D.updateMatrix(); trunks.setMatrixAt(ci, D.matrix);
    ci++;
  }
  // 採点の構図（谷道を東へ向いた25秒の画面）の左手の山肌にも杉。近い肩の斜面だけで、道の縁と小屋は空ける（10/29 18:10 採点：背の山の杉）。
  yield 1; for (let t = 0; t < 4000 && ci < 1450; t++) {
    yield 1; const x = -50 + random() * 90, z = -14 - random() * 34, y = W.heightAt(x, z);
    if (y < W.heightAt(x, 0) + 3 || roadDistance(x, z) < 12 || peopleDistance(x, z) < 8) continue;
    if (Math.sin(x * 0.09 + z * 0.05) * Math.cos(z * 0.11) < -0.45 + random() * 0.3) continue;
    const h = 9 + random() * 7, wd = h * (0.24 + random() * 0.06);
    D.quaternion.identity(); D.rotation.set((random() - 0.5) * 0.08, random() * 6.28, (random() - 0.5) * 0.08);
    D.position.set(x, y + 1.5 + h * 0.55, z); D.scale.set(wd, h * 0.9, wd); D.updateMatrix(); cones.setMatrixAt(ci, D.matrix); cones.setColorAt(ci, leaf.copy(leafA).lerp(leafB, random()).multiplyScalar(0.75 + random() * 0.4));
    D.position.set(x, y + 1.0, z); D.scale.set(0.35, 3, 0.35); D.updateMatrix(); trunks.setMatrixAt(ci, D.matrix);
    ci++;
  }
  yield 1; for (const m of [cones, trunks]) { yield 1; m.count = ci; m.castShadow = true; m.computeBoundingSphere(); }
  if (cones.instanceColor) cones.instanceColor.needsUpdate = true;
  if (k2Swap(W, 'sugi', trunks, [cones], 420)) rt.scene.add(snow);   // 01/01 T5：共通の木（?k2ki=1）
  else rt.scene.add(snow, ...splitCells(cones, 80), trunks);
  if (!F18OLD()) { snow.userData.fullReach = true; meshViewCull(snow, 48, rt.scene); }   // 12/04 F18（d15 終盤）：雪の斑 2.5万三角を毎コマ全部送っていた → 画面に入る升だけ（形・色は同じ）
}

// 本の井楼・走り櫓の丸太の組み方、清洲の板塀を、山里の小さな物へ読み替える。
// 位置・工作物は推定。逃れる武田に常設の本陣や攻城櫓を足さない。
// 全て設営時にまとめる静物。兵・当たり・毎コマの処理は増やさない。
function tanoFieldLife(rt) {
  const W = rt.world, shape = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
  const timber = [], boards = [], bamboo = [], cord = [], earth = [];
  const put = (list, x, y, z, sx, sy, sz, angle = 0) => {
    shape.position.set(x, y, z); shape.rotation.set(0, angle, 0);
    shape.scale.set(sx, sy, sz); shape.updateMatrix(); list.push(shape.matrix.clone());
  };
  const pole = (list, x, y, z, bx, by, bz, r) => {
    dir.set(bx - x, by - y, bz - z);
    const length = dir.length();
    shape.position.set((x + bx) / 2, (y + by) / 2, (z + bz) / 2);
    shape.quaternion.setFromUnitVectors(up, dir.multiplyScalar(1 / length));
    shape.scale.set(r, length, r); shape.updateMatrix(); list.push(shape.matrix.clone());
  };
  // 道脇の作業小屋に片流れの荷庇。丸太の横木は柱から少し突き出す。
  // 柱の脚を一つずつ接地し、斜面に平たい台座を貼らない。
  for (const [cx, cz] of [[-112, -16], [-22, -17]]) {
    const top = Math.max(W.heightAt(cx - 1.4, cz), W.heightAt(cx + 1.4, cz)) + 2;
    for (const side of [-1, 1]) {
      const x = cx + side * 1.4, y = W.heightAt(x, cz);
      pole(timber, x, y - .12, cz, x, top + .2, cz, .085);
      pole(timber, x, top, cz + .25, x, top + .4, cz - 1.75, .065);
      for (const dy of [-.07, .02, .11])
        pole(cord, x - .12, top + dy, cz, x + .12, top + dy, cz, .018);
    }
    pole(timber, cx - 1.7, top, cz, cx + 1.7, top, cz, .095);
    for (let i = 0; i < 13; i++) {
      const x = cx - 1.5 + i * .25;
      // 不ぞろいな割板。奥側を持ち上げた庇の勾配に合わせる。
      shape.position.set(x, top + .23, cz - .75);
      shape.rotation.set(Math.atan(.2), 0, 0); shape.scale.set(.235, .045, 2.05 + (i % 3) * .06);
      shape.updateMatrix(); boards.push(shape.matrix.clone());
    }
    // 炊具の薪と竹束は道の外、軒下に寄せる。
    for (let bundle = 0; bundle < 2; bundle++) {
      const x = cx + bundle * .9 - .45, z = cz - .6, y = W.heightAt(x, z);
      for (let k = 0; k < 9; k++) {
        const dx = (k % 3 - 1) * .12, dz = (Math.floor(k / 3) - 1) * .12;
        pole(bamboo, x + dx, y, z + dz, x + dx + .16, y + 1.45 + (k % 2) * .12, z + dz, .052);
      }
      for (const h of [.35, 1.05]) for (const side of [-1, 1]) {
        pole(cord, x - .21, y + h, z + side * .22, x + .28, y + h, z + side * .22, .02);
        pole(cord, x + side * .24, y + h, z - .22, x + side * .24, y + h, z + .22, .02);
      }
    }
  }
  // 村の細道と民家の間にだけ早春の小畑。谷道・川・屋敷の乱戦は空ける。
  // 畝は短い土塊で地面へなじませ、田植え前の里に夏の稲を並べない。
  for (const [cx, cz] of [[98, -45], [138, -45]]) {
    for (let row = 0; row < 5; row++) for (let k = 0; k < 10; k++) {
      const x = cx - 3.8 + k * .8, z = cz - 1.8 + row * .85;
      put(earth, x, W.heightAt(x, z) + .025, z, .88, .13 + (k % 3) * .018, .34, .025 * Math.sin(k));
    }
    // 畑の背だけ低い粗朶柵。横木の高さも地面に沿わせる。
    for (let k = 0; k < 9; k++) {
      const x = cx - 4 + k, z = cz - 2.6, y = W.heightAt(x, z);
      pole(timber, x, y - .1, z, x + .06, y + .85 + (k % 3) * .06, z, .038);
      if (k < 8) for (const h of [.3, .65])
        pole(bamboo, x, y + h, z, x + 1, W.heightAt(x + 1, z) + h, z, .026);
    }
  }
  // 追手の荷置き場に一枚だけ布の風除け。大本陣の四面囲いにはしない。
  // 12/05 15:50 UTC クラウド 田野の持ち主（⑥写真 act bot 描く 1529_1・始まり：谷道の左に無地の白い布が三本の柱に張られ、干し物か白い板に見えた）
  //   → 滝川の手の荷置き場と分かるよう、陣幕と同じ生成りに滝川の紋を二つ染めた布へ（形・描く回数は同じ。絵は陣幕と共有）。
  const clothPos = [], clothColor = [], clothUv = [], cx = -102, cz = -11;
  for (let i = 0; i <= 3; i++) {
    const x = cx - 3 + i * 2, y = W.heightAt(x, cz);
    pole(timber, x, y - .1, cz, x, y + 2.2, cz, .055);
  }
  for (let i = 0; i < 30; i++) {
    const points = [];
    for (const x of [cx - 3 + i * .2, cx - 3 + (i + 1) * .2]) {
      const y = W.heightAt(x, cz), fold = Math.sin((x - cx) * Math.PI * 3);
      points.push([x, y + .25 + .035 * fold, cz + .09 * fold], [x, y + 2.02 - .06 * Math.sin((x - cx) * Math.PI) ** 2, cz]);
    }
    const shade = .9 + .05 * Math.sin(i * 1.8);
    for (const k of [0, 2, 1, 1, 2, 3]) {
      clothPos.push(...points[k]); clothColor.push(shade, shade * .97, shade * .9);
      clothUv.push((i + (k >> 1)) * .2 / 4 + .25, k & 1);
    }
  }
  const cloth = new THREE.BufferGeometry();
  cloth.setAttribute('position', new THREE.Float32BufferAttribute(clothPos, 3));
  cloth.setAttribute('color', new THREE.Float32BufferAttribute(clothColor, 3)); cloth.computeVertexNormals();
  cloth.setAttribute('uv', new THREE.Float32BufferAttribute(clothUv, 2));
  const clothTex = jinmakuTexture('takigawa').clone(); clothTex.wrapS = THREE.RepeatWrapping; clothTex.needsUpdate = true;
  rt.scene.add(new THREE.Mesh(cloth, new THREE.MeshLambertMaterial({ map: clothTex, vertexColors: true, side: THREE.DoubleSide })));
  // 五つの共有描画へまとめる。動かない物には影の追加描画も毎コマの更新も不要。
  // 12/12 クラウド 田野の持ち主（重さ・全アカウントの最優先）：前は色ごとに五つの描き（木・板・竹・縄・土）。同じ形の物は一つにまとめ、
  //   色は一本ずつの色（instanceColor）で持つ＝丸い物（木・竹・縄）と箱（板・土）の二つの描き（色・形・置き場は同じ）
  const round = new THREE.CylinderGeometry(1, 1, 1, 5), box = new THREE.BoxGeometry(1, 1, 1), col = new THREE.Color();
  for (const [geometry, parts] of [[round, [[timber, 0x61503b], [bamboo, 0x87805a], [cord, 0xada080]]], [box, [[boards, 0x79664a], [earth, 0x5e4e38]]]]) {
    const n = parts.reduce((a, [list]) => a + list.length, 0);
    if (!n) continue;
    const mesh = new THREE.InstancedMesh(geometry, new THREE.MeshLambertMaterial({ color: 0xffffff }), n);
    let i = 0;
    for (const [list, color] of parts) { col.setHex(color); for (const m of list) { mesh.setMatrixAt(i, m); mesh.setColorAt(i, col); i++; } }
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; mesh.computeBoundingSphere(); rt.scene.add(mesh);
  }
  // 炊煙は里の一軒だけ。既存の粒の入れ物を使い、午前の谷を濃煙で覆わない。
  W.addSmokeColumn(86, W.heightAt(86, -47) + 3.6, -47, { size: .35 });
}

// 谷道の土を砂色の一枚にしない（10/28 点付け「道は砂色の一枚。道に轍と草を」）。持ち場から25秒の道（x -140〜70）だけ、
// 湿って黒ずんだ斑・轍に溜まった雪解け水・真ん中の筋と肩の枯れ草と若草・小石を、地面の材質一つの中で足す（形・描画は増やさない）。
function tanoRoadGround(rt) {
  const mat = rt.world.terrain.material, compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('diffuseColor.rgb *= col;', `
      {
        float tx = vWP.x;
        float rz = tx < -120.0 ? mix(6.0, -4.0, (tx + 190.0) / 70.0) : tx < -60.0 ? mix(-4.0, 4.0, (tx + 120.0) / 60.0)
          : tx < -10.0 ? mix(4.0, -2.0, (tx + 60.0) / 50.0) : tx < 30.0 ? mix(-2.0, 2.0, (tx + 10.0) / 40.0) : mix(2.0, -4.0, (tx - 30.0) / 40.0);
        float dz = abs(vWP.z - rz);
        float on = smoothstep(-150.0, -138.0, tx) * (1.0 - smoothstep(62.0, 74.0, tx)) * (1.0 - smoothstep(6.0, 8.5, dz));
        float m1 = texture2D(tMacro, vWP.xz * 0.06 + 0.37).r, m2 = texture2D(tMacro, vWP.xz * 0.3 + 0.11).r, m3 = texture2D(tMacro, vWP.xz * 0.8 + 0.63).r;
        m2 = clamp((m2 - 0.5) * 2.4 + 0.5, 0.0, 1.0); m3 = clamp((m3 - 0.5) * 2.4 + 0.5, 0.0, 1.0);
        // 大きな湿った黒い斑は道幅の半分ほどの大きさで、日なたでも見える濃さに（細かい斑だけでは砂色の一枚に見えた 10/28）。
        float wetM = texture2D(tMacro, vWP.xz * 0.025 + 0.71).r;
        // 灰の平たい帯に見えた（10/29 採点）：道の土は踏まれた茶の土に寄せ、泥の斑を濃く大きく。
        vec3 rc = col * vec3(0.92, 0.8, 0.64) * mix(1.0, 0.62, smoothstep(0.45, 0.65, m1));
        rc = mix(rc, vec3(0.16, 0.12, 0.08), smoothstep(0.55, 0.7, m1 * 0.6 + m2 * 0.5) * 0.75);
        rc = mix(rc, col * vec3(0.42, 0.4, 0.38), smoothstep(0.48, 0.6, wetM) * 0.85);
        float bend = 1.05 + sin(tx * 0.13) * 0.18;
        // 11/19 クラウド（田野の持ち主 07:50・⑥150秒の写真）：二筋が幅六十糎の真っ直ぐな灰の帯で、舗装の線のように見えた。
        //   山里の細道の轍は幅二十糎ほどで、所々ぬかるみに消える。筋を細くし、斑（m3）で途切れさせ、左右で揺らぎをずらす。
        float wob = sin(tx * 0.71 + vWP.z * 0.3) * 0.06 + (m2 - 0.5) * 0.08;
        float rut = max(1.0 - smoothstep(0.07, 0.2, abs(dz - bend - wob)), 1.0 - smoothstep(0.07, 0.2, abs(dz + bend + wob * 0.7)))   // 荷車の二筋（道の芯の左右）
          * (0.35 + 0.65 * smoothstep(0.3, 0.55, m3));
        rc = mix(rc, vec3(0.07, 0.06, 0.045), rut * 0.7);
        // 轍に溜まった雪解け水は空の灰でなく、泥を透かした暗い茶の照りに。
        rc = mix(rc, vec3(0.13, 0.11, 0.085) + m2 * 0.03, rut * smoothstep(0.52, 0.62, m1) * 0.9);
        // 轍の縁に押し出された泥の畝と、道を横切る足形の踏み跡。
        float ridge = max(1.0 - smoothstep(0.08, 0.22, abs(abs(dz - bend) - 0.42)), 1.0 - smoothstep(0.08, 0.22, abs(abs(dz + bend) - 0.42)));
        rc = mix(rc, col * vec3(1.05, 0.92, 0.74), ridge * 0.5);
        float steps = smoothstep(0.7, 0.8, texture2D(tMacro, vec2(tx * 0.9, vWP.z * 2.2) + 0.29).r) * (1.0 - rut);
        rc = mix(rc, vec3(0.11, 0.09, 0.065), steps * 0.55);
        float mid = (1.0 - smoothstep(0.35, 0.6, dz)) * smoothstep(0.42, 0.6, m2 + m3 * 0.3);
        float shoulder = smoothstep(2.2, 3.4, dz) * smoothstep(0.38, 0.58, m2 + m3 * 0.25);
        vec3 grassC = mix(vec3(0.4, 0.34, 0.15), vec3(0.22, 0.3, 0.1), smoothstep(0.45, 0.75, m3));
        rc = mix(rc, grassC, max(mid, shoulder) * 0.85);
        rc = mix(rc, vec3(0.5, 0.49, 0.46) * mix(0.8, 1.1, m2), smoothstep(0.78, 0.86, m3) * (1.0 - rut) * 0.8);
        // 道の外の谷底も、枯れ草の株の群れと芽吹きの若草・踏まれた土の斑に（砂色の平らな野にしない）。
        float fl = smoothstep(-150.0, -138.0, tx) * (1.0 - smoothstep(62.0, 74.0, tx)) * smoothstep(4.0, 7.0, dz) * (1.0 - smoothstep(20.0, 26.0, dz));
        float clump = smoothstep(0.4, 0.55, m2 * 0.7 + m3 * 0.45) * smoothstep(0.3, 0.5, m1 + 0.15);
        vec3 fc = mix(col * vec3(0.8, 0.8, 0.82), grassC * mix(0.8, 1.15, m3), clump * 0.9);
        fc = mix(fc, vec3(0.13, 0.11, 0.08), smoothstep(0.62, 0.72, m1) * (1.0 - clump) * 0.6);
        fc = mix(fc, vec3(0.5, 0.49, 0.46) * mix(0.8, 1.1, m2), smoothstep(0.82, 0.9, m3) * 0.7);
        col = mix(col, fc, fl);
        col = mix(col, rc, on);
      }
      diffuseColor.rgb *= col;`);
  };
  mat.customProgramCacheKey = () => key + '|田野の谷道';
  mat.needsUpdate = true;
}

// 荷を運んだ二筋と足で擦れた道端。高さ・通行・戦う間合いは変えない。
function tanoRoadWear(rt) {
  const points = [], colors = [];
  for (let j = 1; j < ROAD.length; j++) {
    const a = ROAD[j - 1], b = ROAD[j], dx = b[0] - a[0], dz = b[1] - a[1];
    const length = Math.hypot(dx, dz), nx = -dz / length, nz = dx / length;
    const steps = Math.ceil(length / 1.5);
    for (const side of [-1, 1]) for (let i = 0; i < steps; i++) {
      // 12/05 クラウド（田野の持ち主 17:30・⑥写真）：二筋が谷道から柵の口・屋敷の庭・家の戸口まで途切れず真っ直ぐ続き、
      //   灰の線路に見えた。荷車は屋敷の柵の内へ入らない＝庭とその手前の口（x 100 より奥）には引かない。
      //   谷道でも所々ぬかるみと草に消える（左右でずらした揺らぎで二〜五m ずつ途切れさせる）。束は一つのまま。
      const mx = a[0] + dx * (i + .5) / steps, mz = a[1] + dz * (i + .5) / steps;
      if (mx > 100 || inYard(mx, mz)) continue;
      if (Math.sin(mx * .37 + side * 1.9) + Math.sin(mx * .113 + j * 2.3 + side) * .8 < -.55) continue;
      const corners = [];
      for (const t of [i / steps, (i + 1) / steps]) {
        const bend = side * 1.05 + Math.sin((a[0] + dx * t) * .13) * .18;
        const width = .1 + .05 * (1 + Math.sin((a[0] + dx * t) * .51));   // 12/05 幅を二〜四十糎に（山里の轍）
        for (const edge of [-1, 1]) {
          const x = a[0] + dx * t + nx * (bend + edge * width);
          const z = a[1] + dz * t + nz * (bend + edge * width);
          corners.push([x, rt.world.heightAt(x, z) + .035, z]);
        }
      }
      // 灰に見えないよう、湿った泥の茶に寄せる。
      const shade = .1 + .03 * (1 + Math.sin(i * 1.7 + j));
      for (const k of [0, 2, 1, 1, 2, 3]) { points.push(...corners[k]); colors.push(shade, shade * .78, shade * .52); }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .45, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  rt.scene.add(mesh);
  // 轍の間の盛り上がりと道の肩に、踏み残された枯れ草の株。持ち場の前後（x -130〜70）だけ、一つの束で。
  const spots = [];
  for (let j = 1; j < ROAD.length; j++) {
    const a = ROAD[j - 1], b = ROAD[j], dx = b[0] - a[0], dz = b[1] - a[1];
    const length = Math.hypot(dx, dz), nx = -dz / length, nz = dx / length;
    for (let d = 0; d < length; d += 1.6) {
      const x0 = a[0] + dx * d / length, z0 = a[1] + dz * d / length;
      if (x0 < -130 || x0 > 70) continue;
      const k = Math.sin(x0 * 12.9898 + z0 * 78.233) * 43758.5453, r = k - Math.floor(k);
      // 真ん中の筋は二つに一つ、肩は両側に。
      for (const off of r < .5 ? [0, -2.6 - r, 2.6 + r] : [-2.4 - r, 2.4 + r]) {
        spots.push([x0 + nx * off + (r - .5) * .8, z0 + nz * off, r]);
      }
    }
  }
  const tuft = new THREE.InstancedMesh(rockTuftShape(), new THREE.MeshLambertMaterial({ color: 0x7d7a4c, side: THREE.DoubleSide }), spots.length);
  const o = new THREE.Object3D();
  spots.forEach(([x, z, r], i) => {
    o.position.set(x, rt.world.heightAt(x, z) - .02, z); o.rotation.set(0, r * 6.28, 0);
    const sc = .7 + r * .6; o.scale.set(sc, sc * (.8 + r * .5), sc); o.updateMatrix(); tuft.setMatrixAt(i, o.matrix);
  });
  tuft.receiveShadow = true; rt.scene.add(tuft);
}

// ---- 共通の小道具（組E の戦で使い回す） ----
// 味方の鉄砲の組に一斉射を任せる。込めたまま待たせ（holdFire）、敵の前線が near m まで寄せたら「放て」で撃たせ、敵の気勢を下げる。
// o：{ guns: () => [隊], foes: () => [隊], who: 話し手, near: 38, drop: 25, max: 60（この秒を過ぎたら待たずに撃つ）, line: 見出しの小さな字, say: 合図の台詞, onFire(rt) }
export function volleyAt(rt, o) {
  const guns = o.guns() || [];
  for (const g of guns) { g.holdFire = true; g.fire = true; }
  const t0 = rt.t;
  let released = false;
  const tick = () => {
    if (rt.over || rt.flags.ending || !rt.player.u.alive) return;
    const groups = o.guns() || [], foes = o.foes() || [];
    // 槍の寄せや次の持ち場へ移った後の予約は、射撃待機の下知を上書きしない。
    if (!groups.length) return;
    let able = false, ready = false, fired = false;
    for (const g of groups) {
      if (!fighting(g)) continue;
      for (const u of g.units) {
        if (!u.alive || u.fleeing || u.woundOut || u.noTarget || u.type !== 'gun') continue;
        // 最後の一発は発砲と同時に残弾が零になる。撃った事を先に拾う。
        if (released && u.fireT > 0) fired = true;
        if (u.gunAmmo === 0) continue;
        able = true;
        if (u.cd > 0 || u.reload || u.stagger > 0 || u.mounted) continue;
        for (const f of foes) {
          if (!fighting(f)) continue;
          for (const v of f.units) {
            if (!v.alive || v.fleeing || v.woundOut || v.noTarget || v.isStruct) continue;
            const d = Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z);
            if (d > (rt.t - t0 > (o.max ?? 60) ? 100 : o.near ?? 38) || rt.army.shotBlocked(u, v.pos) || rt.army.hiddenBehind(u, v) || rt.army.allyInLine(u, v, d)) continue;
            ready = true; break;
          }
          if (ready) break;
        }
      }
    }
    // 谷道は曲がりと味方の背で狙いが通らず、合図の鉄砲が一度も鳴らないまま押し合いになった（critic60 田野 15「鉄砲の煙が無い」）。
    // 合図から二十秒で射撃を許す。音と煙だけで撃った扱いにはしない。
    if (!released && (ready || rt.t - t0 > 20)) {
      released = true; o._relT = rt.t;
      for (const g of groups) g.holdFire = false;
      rt.say(o.who || '鉄砲頭', o.say || '敵が見えたぞ……放て！', 3);
    }
    if (released && !fired && rt.t - o._relT > 8) {
      for (const g of groups) for (const u of g.units) {
        if (!fighting(g) || !u.alive || u.gone || u.type !== 'gun' || u.fleeing || u.woundOut || u.noTarget ||
            u.gunAmmo === 0 || u.cd > 0 || u.reload || u.stagger > 0 || u.mounted || u.atk) continue;
        for (const f of foes) {
          if (!fighting(f)) continue;
          for (const v of f.units) {
            if (!v.alive || v.gone || v.fleeing || v.woundOut || v.noTarget || v.isStruct || v.team === u.team) continue;
            const d = Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z);
            if (d > 100 || rt.army.shotBlocked(u, v.pos) || rt.army.hiddenBehind(u, v) || rt.army.allyInLine(u, v, d)) continue;
            u.heading = Math.atan2(v.pos.x - u.pos.x, v.pos.z - u.pos.z);
            const ammo = u.gunAmmo ?? 20;
            const shot = rt.army.fireGun(u, v);
            // 筒先を壁に遮られた時は弾を使っていない。不発で弾を使った時だけは装填する。
            if (shot || (u.gunAmmo ?? 20) < ammo) {
              rt.army.startReload(u); rt.army.gunRotate(u);
            }
            if (shot) fired = true;
            break;
          }
          if (u.reload || fired) break;
        }
      }
    }
    if (fired) {
      // 音・煙・命中・士気は実兵の射撃に任せ、同じ射撃を重ねない。
      rt.banner('一斉射', o.line || '味方の鉄砲が放たれた。槍の列を保て');
      if (o.onFire) o.onFire(rt, foes);
      return;
    }
    if (!able) { for (const g of guns) g.holdFire = false; return; }
    if (!foes.some(fighting)) { for (const g of guns) g.holdFire = false; return; }
    rt.after(0.2, tick);
  };
  rt.after(0.2, tick);
}
// 武田の騎馬の大きな塊を遠くに見せる（軽い作り）。facing は向く先
export function horseHost(rt, x, z, w, d, count, facing, seed) {
  return rt.world.addDistantArmy({ x, z, w, d, count, facing, armor: 0x3a2622, flagTex: flagTexture('takeda'), mon: 'takeda', seed, kind: 'cavalry' });
}

// 今の段が右上の五つの目標のどれか（段は七つ・目標は五つ。11/18 クラウド k365-26）
const tanoMission = (rt) => { const D = rt.flags.dp; if (!D || D.i < 0) return -1; const s = D.steps?.[Math.min(D.i, D.steps.length - 1)]; return D.i >= D.steps.length ? 5 : s?.m ?? D.i; };
// 12/10 クラウドか おかしい所 773：?k773=0 で前（続きの段の間も右上が⑤の字と 43/46 のまま）
const K1211TANO = !/[?&]k1211tano=0(&|$)/.test(globalThis.location?.search || '');
const K773 = !/[?&]k773=0/.test(globalThis.location?.search || '');
const K1228MG_OFF = /[?&]k1228mg=0(&|$)/.test(globalThis.location?.search || '');   // 12/28 15:50 ⑤の残りが父子三人だけの時は数を出さない
const tanoFighter = (u) => !!u && u.alive && !u.gone && !u.dying &&
  !u.fleeing && !u.woundOut && !u.noTarget && !u.isStruct && !u.group?.civ;
function tanoNearestFoe(rt) {
  const F = rt.flags, C = F.dp?.cur, p = rt.player.u.pos;
  if (F.ending || rt.over || !C || C.s.kind === 'move') return null;
  if (rt.t < C.foeAt && (!C.foe || !C.foe.group?.routed && tanoFighter(C.foe) &&
      (C.s.phase !== 'tano' || p.x < 100 || C.foe.pos.x > p.x - 30))) return C.foe;
  C.foeAt = rt.t + .25;
  // 11/29 01:45 UTC クラウド 田野の持ち主（K582・act bot 0132 の412〜422秒「行けず：土屋の兵（歩けない地面）」）：屋敷の縁・塀の際など
  //   歩けない地面に立つ守兵を的にすると、ピンも本人も寄れない。歩ける所に立つ者を先に選び、居ない時だけ今まで通り一番近い者（高遠の guardPinAt と同じ）。
  let target = null, best = Infinity, any = null, anyBest = Infinity;
  const w = rt.world;
  for (const g of C.s.phase === 'tano' ? F.defenders : C.groups) {
    if (g.routed) continue;
    for (const u of g.units) {
      if (!tanoFighter(u) || C.s.phase === 'tano' && p.x >= 100 && u.pos.x <= p.x - 30) continue;
      const d = (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2;
      if (d < anyBest) { anyBest = d; any = u; }
      if (d < best && w?.walkable?.(u.pos.x, u.pos.z) !== false) { best = d; target = u; }
    }
  }
  if (!target) target = any;
  C.foe = target;
  return target;
}

// 敵の武士は全段を通じて四十一人。段の間に控えを増やさない。
// 10/31 点付け「手前が黒く潰れる」：兵の具足の絵（黒漆）が谷の昼の光で墨一色に潰れた。
//   日の向き・空の返りを替えても絵の黒（線形で 0.04 ほど）は読めなかった。
//   この戦の間だけ、兵の材質（共有の UNIT_HQ と近くの兵の写し）の色を一段上げ（絵の明るさに掛かる）、戦の終わりに戻す。材質は新しく作らない。
const TANO_LIFT = 2.4;
function tanoLiftUnits(rt, dt) {
  const F = rt.flags;
  if (!F.liftMats) {
    const mats = F.liftMats = new Map();
    const dispose = rt.dispose;
    rt.dispose = function () { for (const [m, c] of mats) m.color.copy(c); mats.clear(); return dispose?.call(this); };
  }
  if ((F.liftT = (F.liftT || 0) - dt) > 0) return;
  // 始めの一分は兵の姿が揃うまで細かく、後は後から出る兵の分だけ間をあけて見る。
  F.liftT = (F.liftN = (F.liftN || 0) + 1) > 40 ? 8 : 1.5;
  rt.scene.traverse((o) => {
    const m = o.isMesh && o.material;
    if (!m || Array.isArray(m) || !m.color || F.liftMats.has(m) || !(m.defines?.UNIT_HQ || m.defines?.VAT_BODY || m.userData?.batchAs || m.userData?.nearSoil)) return;
    F.liftMats.set(m, m.color.clone()); m.color.multiplyScalar(TANO_LIFT);
  });
}
// 12/12 クラウド 田野の持ち主（重さ・全アカウントの最優先）：動かない小物（俵の山・竹束）を、同じ材質の物どうし一つの形へ焼き込んで一つの描きにする。
//   形の持ち物（位置・法線・色・uv）が揃わない物・材質の違う物・子を持つ物は、今まで通り一つずつ返す（絵は同じ）
function tanoJoin(meshes) {
  const ok = meshes.length > 1 && meshes.every((m) => m?.isMesh && !m.isInstancedMesh && !m.isSkinnedMesh && !m.children.length && m.material === meshes[0].material && !Array.isArray(m.material));
  if (!ok) return meshes;
  const geos = meshes.map((m) => { m.updateMatrix(); const g = m.geometry.clone().applyMatrix4(m.matrix); return g; });
  const g = mergeGeometries(geos, false);
  for (const x of geos) x.dispose();
  if (!g) return meshes;
  const out = new THREE.Mesh(g, meshes[0].material);
  out.userData = { ...meshes[0].userData }; out.castShadow = meshes[0].castShadow; out.receiveShadow = meshes[0].receiveShadow;
  g.computeBoundingSphere(); g.computeBoundingBox();
  return [out];
}
// 世界の定義（読み込んだまま残る物）に付ける手は外で作り、戦は弱く持つ（設営の中で作ると、閉じた戦が丸ごと記憶に残った。11/17 記憶の測り）
let tanoLive = null;
const K1212TC_OFF = /[?&]k1212tc=0(&|$)/.test(globalThis.location?.search || '');
const K1226TL_OFF = /[?&]k1226tl=0(&|$)/.test(globalThis.location?.search || '');
const K1228OW_OFF = /[?&]k1228ow=0(&|$)/.test(globalThis.location?.search || '');
const K0102NG_OFF = /[?&]k0102ng=0(&|$)/.test(globalThis.location?.search || '');
// 12/26 12:55 UTC クラウド 田野の持ち主（K1497・act bot 0921〜1015-2 の十本：一の段（合流と谷道の物見）は十三〜三十一秒・本人の討ち 0〜1 で、物見六人は先手の刃で締まっていた）：
//   物見の段だけ、本人（と本人の組）の討ちが二つに届くまでは残りの数によらず本人でない刃に六倍固く（k1226tl の『残り三人以下』を物見では外す）。人数・湧き・出し入れ・描く物・本人への強さは触らない（?k1226mo=0 で前）
const K1226MO_OFF = /[?&]k1226mo=0(&|$)/.test(globalThis.location?.search || '');
const K1226MN_OFF = /[?&]k1226mn=0(&|$)/.test(globalThis.location?.search || '');
const K1227KS_OFF = /[?&]k1227ks=0(&|$)/.test(globalThis.location?.search || '');
// 12/27 14:35 UTC クラウド 田野の持ち主（K1497・act bot --mobile 1418 の POSLOG：坂の『安倍宗貞の衆』は七人の組が開戦から安倍一人・殿と二の手は二十人が二人ずつ・物見は十二人が二人）：
//   根＝開戦の上限 150（units.js spawnSteps の REALCAP）が味方を先に立てた後の守兵を削り、持ち場で待つ組（noAI）は削りの覚え（_ntBank）にも入らず、
//   携帯は覚えの起こし（k1433_seki.js nearTopTick）も切＝段になっても一人二人のまま四〜十二秒で締まっていた（岐阜城 k03Refill と同じ根）。
//   作る時に書いた名の無い兵（tanoGuardDress の後）を覚え、本人から六十m より遠い段の始めに、組の六人まで同じ持ち場へ本物で立てる（十人では act bot 六本で倒れ四＝屋敷の段まで長くなり過ぎ）（capKeep で上限に削らせない）。
//   兵は増えるだけで消さない。?k1227rf=0 で前（紙 docs/specs/tano_1227rf.md）
const K1227RF_OFF = /[?&]k1227rf=0(&|$)/.test(globalThis.location?.search || '');
function tanoNoteWant(g, list) { if (g && !K1227RF_OFF) g._tanoWant = list.filter((e) => e && !(e.o && e.o.name)).map((e) => ({ type: e.type, n: e.n ?? 1, o: { ...(e.o || {}) } })); return list; }
function tanoRefill(rt, g, cap = 6) {
  if (K1227RF_OFF || !g?._tanoWant || g._tanoRf || g.routed) return;
  g._tanoRf = true;
  const P = rt.player?.u?.pos, c = g.anchor;
  if (P && c && Math.hypot(c.x - P.x, c.z - P.z) < 60) return;   // 見える近さでは立てない
  let al = 0; for (const u of g.units) if (u.alive && !u.gone && !u.name) al++;
  let room = Math.min(cap, g._tanoWant.reduce((a, e) => a + e.n, 0)) - al;
  if (room <= 0) return;
  const list = [];
  for (const e of g._tanoWant) { const k = Math.min(e.n, room); if (k > 0) { list.push({ type: e.type, n: k, o: { ...e.o } }); room -= k; } }
  g.capKeep = list.reduce((a, e) => a + e.n, 0);
  rt.army.queueSpawn(g, list, () => { if (g.noAI) for (const u of g.units) if (u.alive) { u.noTarget = true; u.invuln = true; } });
}
const K1226LP_OFF = /[?&]k1226lp=0(&|$)/.test(globalThis.location?.search || '');
// 12/27 15:45 UTC クラウド 田野の持ち主（act bot --mobile 1433-3 の953秒〔倒れ〕：屋敷の続きの段で本人が東の端 (143,-5) に詰まり、
//   『秋山の槍組』と『川岸の秋山勢』の二人に交互に突かれ命八十→六を四秒＝退く隙が無く『何でやられたか分からない』）
//   → 柵・屋敷と続きの段だけ、本人の命が三割五分を切れば同時に打ち込むのは一人まで（高遠の三の丸と同じ手・共通の playerAtkMax）。
//   人数・湧き・出し入れ・描く物・一太刀の重さは触らない。?k1227lo=0 で前（紙 docs/specs/tano_1227lo.md）
const K1227LO_OFF = /[?&]k1227lo=0(&|$)/.test(globalThis.location?.search || '');
const K1227FP_OFF = /[?&]k1227fp=0(&|$)/.test(globalThis.location?.search || '');
const K0102FD_OFF = /[?&]k0102fd=0(&|$)/.test(globalThis.location?.search || '');
const K0102KG_OFF = /[?&]k0102kg=0(&|$)/.test(globalThis.location?.search || '');
function tanoAtkMax() {
  const F = tanoLive?.deref()?.flags, C = F?.dp?.cur;
  // 11/28 14:00 クラウド 田野の持ち主（act bot 1328・1334 の六本のうち三本で「無傷で37〜49人討てる」★・受け流し13回・傷0）：
  //   続きの段（k652m・武田の足軽の残り）だけは三人まで同時に打ち込ませる（侍ばかりの元の段は二人のまま・敵の数と一太刀の重さは変えない）
  // 11/28 15:10 クラウド 田野の持ち主（act bot 1455-3・1501-3 で「無傷で57・58人」★・受け流し21回）：続きの段の後で本人の命が九割より多いままなら四人まで（傷を受ければ三人へ戻る）
  if (F?.k652m === 'on' || F?.k652m === 'done') { const pu = tanoLive?.deref()?.player?.u; return pu && pu.maxHp && pu.hp > pu.maxHp * 0.9 ? 3 : !K1227LO_OFF && pu?.maxHp && pu.hp < pu.maxHp * 0.35 ? 1 : 2; }   // 11/28 23:05 続きの段を三十五秒に詰め後の寄せを始めに出した後は、四人・三人だと 361秒で倒れた（act bot 2246）→ 三人・二人   // 続きの段が済んだ後の終わりの段も同じ（act bot 1358-2 の終わりで無傷58人）
  // 柵と屋敷は囲まれやすいため二人のまま。谷道から坂は無傷に近い間だけ三人で打ち返し、傷を受ければ二人に戻す。
  const pu = tanoLive?.deref()?.player?.u;
  if (C && !K1227LO_OFF && ['fence', 'tano'].includes(C.s.phase) && pu?.maxHp && pu.hp < pu.maxHp * 0.35) return 1;
  return !C ? undefined : !['fence', 'tano'].includes(C.s.phase) && pu?.maxHp && pu.hp > pu.maxHp * 0.9 ? 3 : 2;
}
// 11/18 K363 クラウド k365-cloud-50：途中から続ける時、今の持ち場の守兵を音もなく落とし（天目山の方へ）、次の持ち場へ進める
function tanoResumeTo(rt, def, i) {
  const F = rt.flags, D = F.dp;
  if (!D || D.i !== i - 1) return;
  const gs = [...(D.cur?.groups || [])];
  if (D.cur?.s.phase === 'saka' && F.abe) gs.push(F.abe);
  for (const g of gs) if (g?.units) { g.noRout = false; g.routed = true; g.order = 'flee'; g.fleeSet = true; g.fleeDir = { x: 1, z: 0 }; g.morale = 0; for (const u of g.units) if (u.alive && !u.invuln) u.fleeing = true; }
  def.next(rt);
}
const tano = {
  // 12/05 クラウド（田野の持ち主 18:10・⑥写真 1736_2・1804_2）：段2で共通の行き先の白い丸（半径七歩・幅0.5m・白0.85）が、
  //   谷道の上を横切る白い弧の帯に見えた。田野は持ち場ごとに自分で金の細い点線の輪（rt.zone 'dp'）を敷くので丸が二重＝白い丸は出さない
  //   （goalRingDone は使っていない・着いた判定と段の進みは dp のまま。頭の上の行き先の印は残る）
  goalRingOff: true,
  realCap: TANO_TOUCH ? 250 : 250 + fujinRealN('tano'),   // 11/19 army-07：パソコンは布陣の表の分を足す
  // 11/19 クラウド（田野の持ち主 03:05）：パソコンの作り（携帯の八割へ減らさない時）で、四人以上の侍の組が騎馬へ替わり、谷道・崖道・坂の守兵に馬が三〜四騎混じっていた。
  //   田野は勝頼の一行が馬を捨てて山道を落ちた先の戦。守兵は定義どおり徒歩（名のある将の馬上指定は残す）。
  noCavalryMix: true,
  // 11/29 03:50 クラウド 田野の持ち主（K582 act bot --mobile 0337）：続きの段の赤い印が崖の弓衆・小原の組・土屋の兵の『歩けない地面』を五度ずつ指した→組の真ん中でなく、歩ける所に立つ本人に一番近い兵の足元を指す（稲葉山と同じ b_depth の印）
  dpFootMark: true,
  // 全員が退くか歩けない斜面にいる時も、組の中心をそのまま行き先にしない。
  dpFootFallback(rt, g) {
    const p = rt.player.u.pos, w = rt.world;
    let best = null, bd = Infinity;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.dying) continue;
      for (let r = 2; r <= 12; r += 2) for (let i = 0; i < 8; i++) {
        const x = u.pos.x + Math.cos(i * Math.PI / 4) * r, z = u.pos.z + Math.sin(i * Math.PI / 4) * r;
        const y = w.heightAt(x, z);
        if (w.walkable(x, z, y) === false || rt.army.wallBetween?.(p, -1, { x, y, z })) continue;
        const d = Math.hypot(x - u.pos.x, z - u.pos.z) + Math.hypot(x - p.x, z - p.z) * 0.05;
        if (d < bd) { bd = d; best = { x, z }; }
      }
    }
    return best || { x: p.x, z: p.z };
  },
  stackMove: true,   // 11/28 15:05 クラウド 田野の持ち主（act bot 1455 の406秒 tano ★★）：続きの段の『新手の山の逃げ手』9人が move・行き先無のまま (-35,48) に10組重なった→狙い無しで重なる move の組も渦に散らす（三ツ作・千石堀と同じ共通の印）
  // 11/18 K363 クラウド k365-cloud-50（司令塔：cloud-14 の確かめで「途中から続ける」が無い戦）：段は持ち場の並び（F.dp.i 0 谷道の先手〜9 田野の平屋敷）。
  //   前の持ち場の守兵は落ちた物にし、その持ち場から次へ続ける。戦の前の話（使番・小山田）は流さない
  checkpointStep: (rt) => rt.flags.dp?.on ? rt.flags.dp.i : -1,
  resumeSteps: [
    [0, function (rt) { if (!rt.flags.started) { rt.flags.briefSkipped = true; this.valley(rt); } }],
    [1, function (rt) { tanoResumeTo(rt, this, 1); }],
    [2, function (rt) { tanoResumeTo(rt, this, 2); }],
    [3, function (rt) { tanoResumeTo(rt, this, 3); }],
    [4, function (rt) { tanoResumeTo(rt, this, 4); }],
    [5, function (rt) { tanoResumeTo(rt, this, 5); }],
    [6, function (rt) { tanoResumeTo(rt, this, 6); }],
    [7, function (rt) { tanoResumeTo(rt, this, 7); }],
    [8, function (rt) { tanoResumeTo(rt, this, 8); }],
    [9, function (rt) { tanoResumeTo(rt, this, 9); }],
  ],
  // 続ける時の本人の置き場：一つ前の持ち場（そこから今の持ち場へ進む）
  resumeAt(rt, step, from) {
    const s = rt.flags.dp?.steps?.[step - 1];
    return s ? { x: s.at.x, z: s.at.z } : from;
  },
  // 稲生の水準：右上の一行・通れる道のピン一本・大将の印。
  missionSingleLine: true, hideMissionDots: true, goalsAllRows: true,
  noPlayerFoot: true, quietMiss: true, noDodgeCard: true,
  enemyTriangleSigns: true, nearbyAllySignLimit: 0,
  missionPinCaption: '', missionDetail: () => '', missionStatus: () => '',
  minutes: 6,
  // 12/05 クラウド 田野の持ち主（⑥写真：終わりの札が共通の「合戦に勝利／敵を退けた」で、武田の滅びと勝頼父子の最期を見届けた戦に合わない）
  victoryTitle: '武田家 滅亡', victoryCaption: '勝頼父子の最期を見届けた',
  bannerAllowed: (rt, text) => rt.over || !!rt.flags.ending || /討ち取|討死|勝|崩れ/.test(text),
  // 11/4 jin（AW3・AR1）：目標は段ごとに一文で固定（史実の順：谷道→四郎作→鳥居畑の柵→屋敷の奥）。途中で言い方を替えない。
  // 11/18 クラウド（田野の持ち主）：②の段は谷道の殿（-32・-20）から始まるのに、右上が「四郎作の下手で」だけで、斬り合う場所と目標の場所の名が違った。殿の名も入れる。
  missions: ['田野へ続く谷道で滝川の先手に合流せよ', '谷道の殿と四郎作の下手で武田の侍を退けよ', '四郎作の崖道で小宮山友晴の衆を破れ', '鳥居畑の柵の口へ攻め込め', '土屋昌恒を退け、最期を見届けよ'],
  goals5: () => tano.missions.map((text, k) => {
    const progress = [0, 0];
    return {
      kind: 'stage', k, text,
      // 12/10 クラウドか（おかしい所 773「⑤ 土屋昌恒を退け、最期を見届けよ 43/46 が3分止まる」）：守兵を退けた後の続きの段（k652m・十段）の間も
      //   右上が⑤の字と 43/46（残りは父子三人）のまま止まって見えた→続きの段の間は、その段の任務の一行と寄せた敵の数を出す（設楽原・杭瀬川と同じ口・?k773=0 で前）
      textOf: (rt) => (k === 4 && K773 && rt.flags.k652m === 'on' && rt.objectives?.find((x) => x.id === 'dp' && !x.state)?.text) || text,
      // 文と組の名の推測では下手の十四人と柵の十人を拾えない。
      // 実際の守兵を数え、まだ出ていない屋敷の控えは達成数にしない。
      count: (rt) => {
        if (k === 4 && K773 && rt.flags.k652m === 'on') {
          const C = rt.flags.dp?.on && rt.flags.dp.cur;
          if (!C || !(C.nTot > 0)) return null;
          let alive = 0;
          for (const g of C.groups || []) for (const u of g.units || []) if (tanoFighter(u)) alive++;
          return [Math.max(0, C.nTot - alive), C.nTot];
        }
        if (!k || tanoMission(rt) < k) return null;
        let total = 0, left = 0;
        // 最後の残敵判定・勝利判定と揃え、前の持ち場に残った侍も数える。
        for (const i of k === 4 ? [0, 1, 2, 3, 4, 5, 6, 7] : k === 1 ? [6, 7, 0, 1] : k === 2 ? [2, 5] : [k]) {
          const g = rt.flags.defenders?.[i];
          if (!g) continue;
          total += g.units.length;
          if (!g.routed) for (const u of g.units) if (tanoFighter(u)) left++;
        }
        // ⑤は守兵を退けるだけでは終わらない。三人の最期も同じ進み具合に含める。
        // 12/28 15:50 UTC クラウド 田野の持ち主（K1756-94 文句表「895〜927 秒、倒れた者だけの野で『最期を見届けよ 64/67』。見届ける相手がいない」）：
        //   守兵が皆倒れて残りが父子三人だけの時は、討つ数でなく庭へ行く段なので数を出さない（▼は庭の見届けの印のまま・?k1228mg=0 で前・紙 docs/specs/tano_1228mg.md）
        if (k === 4 && !K1228MG_OFF && left === 0 && !rt.flags.principalsDead) return null;
        if (k === 4) {
          const principals = rt.flags.principals?.units || NO_FOES;
          total += principals.length;
          if (!rt.flags.principalsDead) left += principals.length;
        }
        progress[0] = total - left; progress[1] = total;
        return total ? progress : null;
      },
      check: (rt) => k === 4 ? !!rt.flags.principalsDead : tanoMission(rt) > k,
    };
  }),
  // 将一人の討ち取りでは衆の撃退にならない。屋敷の任務は三人の最期まで待つ。
  namedKillCompletesObjectives: false,
  // 勝頼父子は平屋敷の奥。柵の口を破って屋敷へ入るまでは、手前の兵の頭の上に名札を出さない（critic60 田野 12）
  hideNameTag: (u, rt) => u.group?.name === '武田父子の居所' && !u.nameOpen ||
    !!rt && u.team === 1 && Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) > tano.nameRange,
  // 民家はカメラを寄せる当たり（camBlock）を持つので、カメラと本人の間の家の面を抜かない（critic60 田野 23「近づくと家が透けて欠ける」）
  nearSlab: false,
  missionOf(rt) {
    // 敵の印や射撃待ちでは任務の番号を替えない。文と同じ進行段を示す。
    if (rt.flags.lastView) return 4;
    return Math.max(0, Math.min(this.missions.length - 1, Math.max(0, tanoMission(rt))));
  },
  missionHeading(rt) {
    // ⑤は三人の最期と語りまで続く。途中で集合の目標へ替えない。
    if (rt.flags.lastView && !rt.over) return this.missions[4];
    // 11/16 iMac n-kwatch：「味方と集まれ」は kaito が何をする所か分からないと言った言い方（AR1・AW3）。勝ちの見出し「追わず、組をそろえよ」と同じ言葉にそろえる
    if (rt.flags.ending || rt.over) return rt.flags.lastView || rt.tracker.main ? '追わず、田野の柵の前で組をそろえよ' : '味方と退け';
    const F = rt.flags, C = F.dp?.cur;
    // 待ち場への案内は印と鉄砲頭の下知に任せ、五つの目標の文は替えない。
    if (C?.s?.head) return C.s.head;
    const i = C ? Math.max(0, tanoMission(rt)) : 0;
    return this.missions[Math.max(0, Math.min(this.missions.length - 1, i))];
  },
  // 勝頼は自害する大将。印だけを付け、討ち取りの的へ変えない。
  commanderSignTarget(rt) {
    const u = rt.flags.principals?.units[0], p = rt.player.u.pos;
    // 11/3 点付け：崖道（百二十歩先）から勝頼の大きな名札が空に浮いた。名を出す距離（nameRange）に入ってから印を付ける。
    return !rt.flags.principalsDead && u?.nameOpen && u.alive && !u.gone && !u.dying && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) <= tano.nameRange ? u : null;
  },
  mapCommanderAlways: true,
  foeMarkVisible: (rt, u) => u === rt.def.commanderSignTarget(rt),
  commanderTarget(rt) {
    const u = tanoNearestFoe(rt);
    return u?.name === '小宮山友晴' || u?.name === '土屋昌恒' ? u : null;
  },
  namedGuideTarget(rt) { return this.commanderTarget(rt); },
  missionSignTarget(rt) { return tanoNearestFoe(rt); },
  // 頭上の▼も同じ固定の所へ（近い敵の固まりへ動かさない）。字は添えない。
  goalSignNoLabel: true,
  // 地面・画面の矢印と旗の案内は出さない（BH6・AP12）。行き先は真上の▼一つ。
  pinOnlyDestination: true,
  goalTargetOverride(rt) {
    const q = this.missionPin(rt);
    if (!q) return null;
    const t = rt.flags.tanoGoal || (rt.flags.tanoGoal = { x: 0, z: 0, action: '', unit: null, label: '', boss: false });
    t.x = q.x; t.z = q.z;
    return t;
  },
  // 11/4 jin（AW3・BK4・BH6）：行き先は段ごとの固定の所に真上の▼一つ。敵や曲がり角へ動かさない。
  missionPin(rt) {
    const F = rt.flags, C = F.dp?.cur, p = rt.player.u.pos;
    // 11/28 18:00 クラウド 田野の持ち主（K582・act bot 1727・1735 の六本「行けず」★：屋敷の段の▼ (120,2) へ百八十秒 16m より近づけない）：
    //   柵を押さえた後の続きの段（k652m・庭の近習→崖道の殿→橋の袂→山の逃げ手…）の寄せは本人の周り（谷道 75〜104）から来るのに、▼は柵の内の庭の口に残り、行っても誰も居なかった。
    //   続きの段の間は▼を出さない（高遠・桶狭間の続きの段と同じ手。敵は頭上の印で分かる）。済めば屋敷の最期の▼へ戻る。
    if (F.k652m === 'on') return null;
    // 12/12 K804：共通の逆寄せの間は田野の▼を出さない（ピンは新手の一番近い兵＝jikanPin）
    if (rt._k780j && !rt._k780j.done && (rt._k780j.wave || rt._k780j.gap != null)) return null;
    // ⑤は最期と語りを見届ける所まで。三人が倒れただけでは平屋敷の行き先を消さない。
    if (F.ending && !F.lastView || rt.over || rt.hud?.introWaiting || !rt.player.u.alive) return null;
    const q = F.tanoPin || (F.tanoPin = { x: 0, z: 0 });
    // 鉄砲が鳴るまでは射手の後ろの既存の待ち場へ。寄せ口を指して射線をふさがせない。
    const waiting = !!C?.waiting;
    const destination = F.lastView ? YARD_WITNESS : waiting ? C.waitAt : C?.at || JOIN_AT;
    // 柵の口・屋敷の脇を通る時だけ、その決まった通り口に▼を置く（通り口も固定の所。敵には付けない）。
    // 谷道の隊列用の中継点を出すと、民家の屋根に短い距離の印が次々に現れる。
    // 谷では下知の場所を固定で示し、柵と屋敷を避ける時だけ迂回の点を使う。
    const route = inYard(p.x, p.z) || inYard(destination.x, destination.z)
      ? valleyWay(rt.army, rt.player.u, destination) : destination;
    const turn = route !== destination && Math.hypot(route.x - p.x, route.z - p.z) > .6;
    const pos = turn ? route : destination;
    q.x = pos.x; q.z = pos.z;
    q.unit = null; q.enemy = false; q.route = turn; q.waiting = waiting && !turn; q.defend = false;
    q.always = true; q.silent = true; q.approach = false;
    q.r = q.hide = turn || F.lastView ? .5 : waiting ? 4 : C?.s.kind === 'move' ? 8 : 12;
    q.arrived = Math.hypot(p.x - pos.x, p.z - pos.z) < q.r;
    // 12/28 09:08 UTC クラウド 田野の持ち主（act bot 0850：崖道の段 320秒に射手の後ろの待ち場へ着いて六秒、札も台詞も変わらず★★・K175）：
    //   待ち場へ着いたら、鉄砲頭が一度だけ構えの声を掛ける（台詞一つ・人や湧きは触らない・?k1228nw=0 で前）
    if (waiting && !turn && q.arrived && !F.tanoNwSaid && !/[?&]k1228nw=0(&|$)/.test(globalThis.location?.search || '')) { F.tanoNwSaid = true; rt.say('鉄砲頭', '来たか。構えよ、火蓋を切るぞ', 3); }
    // 12/28 14:10 UTC 同（act bot --mobile 1400・1403 の172・180秒にまた★★：待ち場を一度離れて戻ると、一度きりの声が出ず六秒なにも起きない）：
    //   待ち場へ着き直した時も、前の声から八秒たっていれば別の声を一つ（同じ文は八秒に一度までの決まりの内・?k1228nw2=0 で前）
    { const at = waiting && !turn && q.arrived;
      if (at && !F._tanoNwIn && F.tanoNwSaid && rt.t - (F.tanoNwT ?? rt.t) > 8 && !/[?&]k1228nw2=0(&|$)/.test(globalThis.location?.search || '')) { F.tanoNwT = rt.t; rt.say('鉄砲頭', (F.tanoNwN = (F.tanoNwN || 0) + 1) % 2 ? '退くな、筒の後ろで待て' : 'まだ撃たぬ。そこで待て', 3); }
      if (F.tanoNwSaid && F.tanoNwT == null) F.tanoNwT = rt.t; F._tanoNwIn = at; }
    // 屋敷の境界でも十二歩以内なら arrived になるが、任務は内側へ入るまで進まない。
    // 到着距離だけで印を消さず、段が切り替わるまで実際の入口・持ち場を示す。
    return q;
  },
  jinkei: [TANO_ATTACK, TANO_DEFEND],
  noWake: true, noDistantBattle: true, noTaishoRaid: true, noHorse: true, noCouriers: true, botOrders: true,
  noRevive: true, strictHits: true, armySignals: false,
  // 12/05 クラウド 田野の持ち主（act bot 描く携帯 ⑥写真 山場）：狙う敵の足元の太い輪が、手前の本人の胸の高さに重なって二つ目の輪に見えた→敵は頭上の▼だけ（木津川口・有岡と同じ手）
  noEnemyFootRing: true,
  // 近い味方の顔・兜・胴を濃く残す。目が兵の体へ入る時だけ描く間避ける。
  // 笠だけ透かして頭皮を出さず、槍も本来の太さと長さを保つ。
  nearAllyFadeRadius: 1.1, nearAllySolidBody: true, nearAllyWholeOcclusion: true,
  fadeCloseStandards: true, fadeCloseStandardFrame: true, rangeCueBesideHead: true,
  // 11/19 08:40 クラウド持ち主（⑥40秒の残り②：殿の段で味方の背が本人と標的の間に混む）→ 鴫野と同じ手。本人の少し先と、狙う敵へ向かう九歩までの味方を描く間だけ透かす（数・当たりは変えない）
  nearAllyPastSelf: 1.6, nearAllyGoalReach: 9,
  // 幟は竿の高さを保ち、布を頭より上へ収める。寸法は狭い谷での復元値。
  standardClothScale: 0.72,
  // 崖道で振り向いた時、目のすぐ前の敵の兜・顔が道を隠さないようにする。
  nearEnemyFadeRadius: 1.35,
  rangeCueClearCenter: true,
  // 共通の壁・屋根の最終判定より前で目を寄せる。判定後に軒の内側へ戻さない。
  clampCamera(rt, eye) {
    const player = rt.player;
    if (!player.u.alive || rt.over || player.overHold || player.overK > 0.01 || player.aiming || player.fpWanted() || player.fpK > 0.01 || player.cine || player.camShot || player.introT > 0 || player.lookIdle <= 0.7) return;
    const p = player.u.pos, shoulder = p.y + 1.6;
    for (let k = 0; k < 12 && eye.y > shoulder + 1.2; k++) {
      eye.x += (p.x - eye.x) * 0.25; eye.z += (p.z - eye.z) * 0.25;
      eye.y = Math.max(shoulder + (eye.y - shoulder) * 0.75, rt.world.heightAt(eye.x, eye.z) + 0.65);
    }
  },
  battleDialogue: true, // 鉄砲の下知と最期の知らせ・語りを、音を消していても読めるようにする。
  noticeOnce: true, noAllyReports: true, // 同じ声は一戦一度。遠い将の独り言は運ばない。
  readableLogEntry: true, // 携帯で裸の数字だけを出さず、下知を読む入口と分かるようにする。
  immediateTaskChanges: true, immediatePhaseTasks: true,
  // 近い敵の矢印が出ても、谷道・崖道・柵の下知を短い札に残す。
  keepTaskLabel: true, keepCombatTaskHeading: true,
  // 打ち込む相手が替わっても、下知の札は左上で読み、持ち場の名を保つ。
  keepTaskPanel: true, keepDestinationTask: true,
  // 間合いへ進む時も、下知の札を敵の足元へ動かさない。
  keepApproachTaskPanel: true,
  // 防御中も「どこの敵を押すか」を残し、長押しだけを続けさせない。
  keepTaskWithGuard: true,
  // 接近の案内にも持ち場と味方を残し、一人で敵を追わせない。
  meleeApproachLabel: (rt) => rt.def.taskText(rt, '敵へ構え、味方と押せ'),
  meleeApproachText: (rt) => {
    const C = rt.flags.dp?.cur;
    // 射撃待ちが終わったら寄せの案内へ戻す。段の番号だけで構えを続けさせない。
    if (rt.def.missionOf(rt) === 2 && !rt.flags.volley && !rt.flags.narrowPush &&
        fighting(rt.flags.tgun) && fighting(rt.flags.defenders?.[2]))
      return tanoWaitText(rt);
    if (C?.routeTurn) return C.houseTurn ? '田野の平屋敷の脇へ進め' : C.yardTurn ? '鳥居畑の柵の口へ進め' : '田野へ続く谷道を進め';
    const place = rt.phase === 'narrow' ? '四郎作の崖道' : rt.phase === 'fence' ? '鳥居畑の柵の口'
      : rt.phase === 'tano' ? '田野の平屋敷' : rt.phase === 'valley' ? '四郎作の下手' : rt.phase === 'saka' ? '鳥居畑の坂' : rt.phase === 'oi' ? '谷道の殿' : '田野へ続く谷道';
    return `${place}の敵へ味方と進め`;
  },
  // 浅い傷は部位だけを示す。歩みへの影響と退却の下知を混ぜない。
  woundEffectMin: 0.05,
  woundEffectText: (rt, slow) => slow ? 'けが・歩みが遅い' : '腕のけが・突きが鈍る',
  // 止血後も残る手足の傷だけで、攻めの下知を退避に替え続けない。
  retreatForLimbWounds: false, keepWoundRetreatReason: true, keepRetreatReason: true,
  // 操作の向きだけで退く理由を消さず、出血時は手当てへつなぐ。
  keepRetreatGestureReason: true,
  dodgeMoveCaption: (rt, side) => `${rt.player.u.wounds?.bleed > .0001 ? '出血。手当てへ' : '味方の後ろへ'}。${side}へなぞる`,
  dodgeTurnLabel: (_rt, right, touch) => `味方へ向き直れ。${right ? '右' : '左'}へ${touch ? 'なぞる' : '動かす'}`,
  // 実戦中の見回す教えで、兵と鉄砲の段取りを止めない。
  pauseTurnPractice: false, dodgeTurnDuration: 3,
  // 浅い一撃ごとに寄せの下知を退避へ替えない。深手・出血・包囲・息切れでは退く。
  damageRetreatNeeded: (rt) => !!rt.flags.retreatMarked || rt.player.u.hp < rt.player.u.maxHp * .3 ||
    rt.player.u.wounds?.bleed > .0001 || !!rt.player.u.mobbed || rt.player.sta < 20,
  // 立ち位置を囲う白い人型は歩く本人の姿とずれる。敵の隅印は残す。
  noUnitContrast: true,
  // 肩越しに見える本人を白い輪と矢印で覆わない。行き先の印は残す。
  hidePlayerSign: true,
  // 防御の相手を選ぶ時も同じ間合いにし、離れた敵を追って構え続けない。
  nearThreatRange: 6, meleeThreatRange: 6, meleeThreatHeight: 1.5,
  // 遠い敵や倒れた敵には防御札を出さず、次の持ち場への案内へ戻す。
  waitGuardAllowed(rt, enemy) {
    const p = rt.player.u;
    return !!enemy?.alive && enemy.team !== p.team && !enemy.fleeing && !enemy.woundOut &&
      !enemy.downed && !enemy.dropped && !enemy.noTarget && !enemy.isStruct &&
      (enemy.sidearm || enemy.type !== 'gun' && enemy.type !== 'bow') &&
      Math.abs(enemy.pos.y - p.pos.y) < 1.5 &&
      Math.hypot(enemy.pos.x - p.pos.x, enemy.pos.z - p.pos.z) < 6 &&
      localClear(rt.army, p.pos, enemy.pos);
  },
  // 味方を守る一時の案内でも、谷道・崖道・柵の任務を残す。
  keepRescueTaskLabel: true,
  // 攻め手の任務。近い味方を自動で護衛の相手にして、谷道の下知を隠さない。
  guardGuideAllowed: () => false,
  guardStartText: '一撃を ふせぐ', guardWaitText: '一撃を ふせぐ',
  waitGuardButtonText: '長押しで一撃をふせぐ',
  releaseGuardForAttack: true,
  attackOpening(rt, enemy) {
    const P = rt.player, u = P.u, C = rt.flags.dp?.cur;
    // 射撃を待つ段と終幕では、攻撃へ誘わない。通常の防御はそのまま使える。
    if (!C || C.waiting || rt.flags.ending || rt.over ||
        C.s.phase === 'narrow' && !rt.flags.volley && !rt.flags.narrowPush ||
        !this.waitGuardAllowed(rt, enemy) || enemy.gone || enemy.invuln ||
        enemy.atk || enemy.swing && !enemy.swing.done ||
        Math.hypot(enemy.pos.x - u.pos.x, enemy.pos.z - u.pos.z) >
          P.meleeReach(P.weapon === 'sword' ? 'slash' : 'thrust')) return false;
    // 相手の打ち終わりでも、ほかの敵が本人へ打ち込む間は防ぐ。
    for (const e of rt.army.units) {
      if (!e.alive || e.team === u.team || e.gone || e.fleeing || e.woundOut || e.noTarget) continue;
      if ((e.atk?.target === u || e.swing?.target === u && !e.swing.done) &&
          Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) < 4.5 &&
          !rt.army.wallBetween(u.pos, -1, e.pos)) return false;
    }
    return true;
  },
  // 開いている西の口へ進む戦。柵の脇を通るだけでは、集合の下知を作業札で隠さない。
  // 実際に柵へ歩いて止まった時は倒せる。長押しを始めたら完了まで保つ。
  fenceUseOK: (rt) => rt.player.blockedWalkT >= 0.7 || rt.holdId === 'fence',
  // 歩兵の目印は実際の立ち位置を基準にする。離れた骨の座標を囲まない。
  positionPersonGuide: true,
  // 固定の二歩超の高さでは、小柄な徒歩兵の印が兜から山肌へ離れる。
  // 作成済みの背丈を使い、周囲の刀印は近い敵だけに添える。
  bodyHeightGuides: true, nearbyEnemySignRange: 9,
  // 敵の具足を太枠と大矢印で覆わず、既存の小さな隅印で示す。
  // 11/8 critic60 田野 27：味方にも敵にも地面に黄色の縁の四角い枠が出て、何の印か分からなかった。地面の戦いの印と枠は出さない（印は頭上の▼一つ）
  compactFieldGuides: true, compactCombatGuides: true, groundCombatMarkers: false, subtleTargetFrames: false,
  // 敵の描画が読む指定で足元の短い二弧だけにする。
  // 使われていない四隅の指定では、白い人型と全周の枠が残ってしまう。
  enemyFootSignOnly: true,
  // 間引き描画の古い頭の骨を使わず、今いる床から敵の囲みを測る。
  enemyFrameAtPosition: true,
  // 接近の大輪は足元からの案内へ替える。
  enemySignOnly: true, compactApproachGuide: true, enemyFootRingRadius: 0.45,
  quietCombatCues: true, compactDestinationArea: true, compactHoldGuide: true, groundLockRing: true,
  // 近い退き先・回避先も小さく示し、槍先と敵の体を空ける。
  compactFloorGuides: true, compactDodgeGuide: true, compactDestinationSign: true,
  // 待つ印・集合の旗にも小さい指定を通す。到着の広さは変えない。
  groundFlagGuides: true, goalFlagScale: 0.55,
  // 待機・開幕が強調した輪を求めても、小さい足元の印にそろえる。
  compactFlagEmphasis: true, compactGroundGoalRing: true,
  // 画面外の敵を示す補助旗も同じ大きさへ。通常の旗の縮小指定だけでは届かない。
  destinationPointerScale: 0.55,
  // 待機の旗は実際の床へ置く。頭上へ持ち上げて別の行き先に見せない。
  footFlagGuides: true,
  // 待機・退避の輪も中心だけを示す。到着や防御の判定の広さは保つ。
  smallTaskAreas: true,
  // 退く操作は指元だけで示す。谷を横切る点線と大きな旗で兵を覆わない。
  shortRetreatGesture: true, compactRetreatSign: true, compactRetreatArea: true,
  // 描画で使う長さも指定する。退き先の旗まで白線を引かず、足元で向きだけ示す。
  retreatArrowLength: 72, retreatLinkLength: 140,
  avoidDestinationNotices: true,
  // 移動中・待機中・長押し中で手当ての下知を分ける。
  treatmentTaskGuidance: true, treatmentCrossSign: true, treatmentApproachLabel: '手当ての印へ下がれ',
  // なぞるのは退く操作。印に着いて止まってから、別の長押しで傷を縛る。
  treatmentMoveCaption: '十字の印へ下がり、止まれ',
  // 被弾直後も、出血中は止血できる場所へ。退避と手当てを往復させない。
  preferTreatmentRetreat: () => true,
  retreatPointAllowed(rt, point) {
    const p = rt.player.u.pos;
    const d = distToPolyline(point.x, point.z, ROAD);
    const current = distToPolyline(p.x, p.z, ROAD);
    // 道を外れている時は内へ戻れる。切岸・川底には印を置かない。
    return (inYard(point.x, point.z) || d <= 6 || d < current) &&
      rt.world.slopeTan(point.x, point.z) <= 0.7;
  },
  // 歩ける床同士でも、途中に切岸があれば退き先にしない。
  // 半秒ごとの案内更新だけで調べ、本人の歩行・当たりと同じ判定を使う。
  retreatPathAllowed(rt, point) {
    return this.retreatPointAllowed(rt, point) && rt.player.clearWalkTo(point.x, point.z, false);
  },
  treatmentGuideLabel(rt, cue) {
    const p = rt.player;
    if (p.treatmentLeft <= 0) return '布がない。味方の陰で構えよ';
    if (p.mounted) return '馬をおりて傷を縛れ';
    if (p.treatmentNext > rt.t) return '味方の陰で少し待て';
    if (p.treatmentReady) return p.treating ? '押したまま傷を縛れ' : '「手当て」を三秒長押し';
    // 印に着いても、被弾直後や動いている間はまだ布を巻けない。
    // 味方が離れた時も、古い印の上で手当てを促し続けない。
    return cue?.valid && Math.hypot(cue.x - p.u.pos.x, cue.z - p.u.pos.z) < cue.radius
      ? p.treatmentShelter(p.u.pos) ? '止まって手当てを待て' : '味方のすぐ後ろへ下がれ'
      : '手当ての印へ下がれ';
  },
  // 攻め手の一時の立て直し。退き先と危険の判定は共通の案内を使う。
  retreatGuideLabel(rt, reached) {
    if (rt.hud.retreatGuide?.treatment) return this.treatmentGuideLabel(rt, rt.hud.retreatGuide);
    const u = rt.player.u;
    if (u.wounds?.bleed > 0.0001)
      return rt.player.treatmentLeft > 0 ? this.treatmentGuideLabel(rt, rt.hud.retreatGuide)
        : reached ? '布がない。味方の陰で構えよ' : '布がない。味方の後ろへ';
    if (u.hp < u.maxHp * 0.3 || rt.t < (rt.retreatUntil || 0) || rt.flags.retreatMarked)
      return reached ? '味方のそばで構えよ' : '危ない。味方へ下がれ';
    if (u.mobbed) return reached ? '味方と敵へ構えよ' : '囲まれた。味方へ下がれ';
    if (rt.player.sta < 20) return reached ? 'ここで息を整えよ' : '息切れ。味方へ下がれ';
    return reached ? '味方と敵へ構えよ' : '味方の列へ下がれ';
  },
  taskText(rt, text) {
    // 射手の到着前の印は槍の待機線。「射手の後ろ」と案内して逆へ戻さない。
    if (rt.flags.dp?.cur?.waiting && /射手の後ろ|鉄砲の合図を待て/.test(text))
      return tanoWaitText(rt);
    // 傷の手当て・集合・通り口は、交戦の短い言葉に置き換えない。
    if (/傷|手当て|下が|戻|そろえ|通り口|印まで|印へ進み|ここで鉄砲/.test(text)) return text;
    const place = rt.phase === 'narrow' ? '四郎作の崖道' : rt.phase === 'fence' ? '鳥居畑の柵の口'
      : rt.phase === 'tano' ? '田野の平屋敷' : rt.phase === 'valley' ? '四郎作の下手' : rt.phase === 'saka' ? '鳥居畑の坂' : rt.phase === 'oi' ? '谷道の殿' : '田野へ続く谷道';
    // 歩いて体の向きが変わるたびに別の下知へ切り替えない。
    // 横向きの携帯でも折り返しにくい長さにし、持ち場と行動を伝える。射撃待ちは保つ。
    if (/敵へ体を向けよ/.test(text)) return `${place}の敵へ向き直れ`;
    if (/敵へ構え、味方と押せ/.test(text)) return `${place}で味方と押せ`;
    if (/鉄砲の合図を待て|射手の前を守れ/.test(text)) return '射手の後ろを守れ';
    if (/射手の後ろ/.test(text)) return /印/.test(text) ? text
      : /待て/.test(text) ? '射手の後ろを守れ' : '射手の後ろを守れ';
    if (/鉄砲を待たず/.test(text)) return '四郎作の崖道で槍の組と押せ';
    if (/鉄砲が鳴った|敵へ構え、味方と押せ|先手と谷道の敵を退けよ/.test(text)) return `${place}で味方と押せ`;
    if (/出てくる敵を退け/.test(text)) return '鳥居畑の柵の口で味方と押せ';
    if (/柵の口から入り、奥の敵/.test(text)) return '田野の平屋敷で味方と押せ';
    if (/進み太鼓と法螺/.test(text)) return '田野へ続く谷道の先手へ続け';
    return text;
  },
  namedGuideMarkers: true,
  travelGuideLabel(rt) {
    const C = rt.flags.dp?.cur;
    if (C?.clearSaid) return C.routeTurn ? C.houseTurn ? '田野の平屋敷の脇から集合の印へ'
      : C.yardTurn ? '鳥居畑の柵の口から集合の印へ' : '組をそろえる印へ' : '組をそろえる印へ';
    if (C?.routeTurn) return C.houseTurn ? '田野の平屋敷の脇へ' : C.yardTurn ? '鳥居畑の柵の口へ' : '田野へ続く谷道へ';
    if (C?.waiting) return K1211TANO || rt.flags.tgun?.order === 'hold' ? '射手の後ろの印へ' : '鉄砲を待つ印へ';
    return rt.phase === 'fence' ? '鳥居畑の柵の口へ' : rt.phase === 'tano' ? '田野の平屋敷へ'
      : rt.phase === 'narrow' ? '四郎作の崖道の先手へ' : rt.phase === 'valley' ? '四郎作の下手の先手へ' : rt.phase === 'saka' ? '鳥居畑の坂の先手へ' : rt.phase === 'oi' ? '谷道の殿の先手へ' : '田野へ続く谷道の先手へ';
  },
  armySignals: false, // 下知は田野の段取りで鳴らす。敵を退ける任務に退き太鼓を鳴らさない。
  // 段ごとの寄せと最期の集合を保ち、共通の追撃で後ろの手を動かさない。
  noPursuit: true,
  distanceUnit: 'metres',
  routeDestinationPin: true,
  // 通常の距離欄へまとめ、「旗まで何歩」と「約何間」を重ねない。
  // 手当ての退き先は床の印と指図で示し、文末へ歩数を継ぎ足さない。
  hideGuideSteps: true,
  compactIntro: true,
  // 歩き方の大きな手本は六秒で閉じ、谷道・鉄砲待ちの下知を読めるようにする。
  timedOpening: true,
  introText: '天目山へ逃れる武田勝頼を、滝川一益の手が追う。白に黒の紋と黄の旗は味方、白に赤い菱の旗は敵。谷道を進め。',   // 11/18 クラウド田野 09:58：滝川の旗は白地に黒（K295 図鑑）・河尻は織田の黄。「黄と土色」は旗と違った
    // 11/17 クラウド k365-26：誰が・なぜを足す
  // 最期の言葉は作らない。戦いの下知は場面の復元で、史料の引用ではない。
  battleVoices: { lines: {
    ally: { ambient: ['谷道は石だらけだで', '足元に気をつけやあ', '前の旗が見えるで', '川へ寄ったらいかん'] },
    enemy: { ambient: ['柵の口を離れるな', '谷道から来るぞ', '槍先をそろえよ', '屋敷へ通すな'] },
  } },
  // 次の守兵は動かさず、後詰は先手の損耗か崖道の長い押し合いで支える。
  // 射撃待ちには入らず、既存の兵が道を歩いて列の穴へ寄せる。
  frontlineDensity: { strength: 0.6,
    // 射撃待ちに槍兵を射線へ集めない。敵を退けた後も次の守兵へ先走らない。
    active: (rt) => {
      const C = rt.flags.dp?.cur;
      return !!C && C.groups.some(fighting) &&
        (C.s.phase !== 'narrow' || rt.flags.volley || rt.flags.narrowPush);
    },
    canSend: (rt, g) => g === rt.flags.front ||
    g === rt.flags.kawa && (!fighting(rt.flags.front) || rt.flags.front.count < rt.flags.front.initial / 2 ||
      (rt.flags.dp?.cur?.s.phase === 'narrow' && rt.t - rt.flags.dp.cur.t0 >= 30 ||
       rt.flags.dp?.cur?.s.phase === 'tano' && rt.t - rt.flags.dp.cur.t0 >= 20)) ||
    // 崖道の九人は道を守る。混雑解消で十八歩外へ退かせると切岸へ散る。
    !!rt.flags.dp?.cur?.groups.includes(g) && rt.flags.dp.cur.s.phase !== 'narrow' },
  lordHata: { spear: 12 },
  // 本人・護衛・最期はこの戦で置く。共通の追加兵と討ち取り勝利を使わない。
  taisho: { a: null, b: null },
  // 11/10 クラウド田野：先手まで十二歩で、合流の段が五秒で済んだ。川の衆の後ろ（谷道の手前）から、小山田の陣の横を通って先手へ寄せる。
  spawn: { x: -110, z: -2, heading: Math.PI / 2 },
  // 描画専用の民。兵の名簿・人数・当たり・戦功には加えない。
  civilianCrowd: { bands: PEOPLE_BANDS, fireSize: 1 },
  noFieldMap: true,   // 稲生の標準：小さな地図は出さず、行き先のピンと敵の印に絞る
  playerRegen: 0.02,   // 稲生の標準：戦っていない間は命が戻り、血も止まる（player_hurt.js）
  // 12/26 02:50 UTC クラウド 田野の持ち主（K1497・act bot 0230 の命の底が 110 の 72＝一戦を通して危うい所が無い・『もっと強い奴と斬り合いたい』）：六割→七割二分（?k1226pt=0 で前）
  playerTaken: /[?&]k1226pt=0(&|$)/.test(globalThis.location?.search || '') ? 0.6 : 0.72,   // 受ける傷を六割に（崖道の武田の侍は一太刀が重い。稲生の初陣と同じ）
  // 11/1 実機：谷道で侍の二太刀が 0.6 秒の内に続き、立て直す前に倒れていた。比叡山・志賀と同じく続けての近接に間を置く。
  // 八％の上限と毎秒〇・九％の戻りでは、土屋の刃を重くしても傷がほぼ通らない。
  // 一度の傷は十八％まで、続く傷は三秒で九％まで。立て直す三秒の猶予は残す。
  meleeGrace: { rate: 0.03, burst: 0.18, interval: 3 },
  // 11/18 K358（cloud-07 の照らし直しで act bot が柵の口で倒れた）：打たれる前に迫る向きを知らせる。
  // 11/19 クラウド（田野の持ち主 05:05）：act bot の受けた傷が侍0・足軽0（他の戦は六十〜二百）。描かずの数えで三百秒に打たれた八太刀のうち六太刀が
  //   「知らせの後の無傷（〇・四秒）」で消えていた＝武田の侍の一人一人の初太刀が必ず空を切る（journey「命が一度も減らない」）。向きの知らせは残し、無傷は〇・一秒に。
  attackWarningDelay: 0.1,
  takenMult(rt) { return ['fence', 'tano'].includes(rt.flags.dp?.cur?.s?.phase) ? 0.8 : 1; },   // 柵の口・平屋敷の侍（一太刀34）に退く背を四太刀で討たれた。この二段だけ八割
  // 身の回りの当時の場（timeslip_field.js）。天正十年三月十一日は今の四月初め・甲斐の山あいの早春。
  // 落ちのびる武田方が通った谷の道は踏まれて固く、芽吹き前の枯れ草。崖道と田野の陣の前ほど倒れた槍・武田の旗・脱げた陣笠。
  timeslip: {
    wet: 0.15, dust: 0.4, trample: 0.25, debris: 1.1, arrows: 0.5,
    grass: 0x8e8c62, grassTints: [0xffffff, 0xd8d0a8, 0xb8c090], grassH: 0.85, tallGrass: 1, reeds: 0.6,   // 道の外の枯草と川岸の葦を濃く（10/28）
    // 12/12 15時 UTC クラウド 田野の持ち主（⑥写真 iPhone 横 150秒・鳥居畑の柵の前）：身の回りの細い葉の株（timeslip の草・75株）が
    //   白寄り（#dadad1）のまま茶色の地に白い羽のように浮いた → 早春の枯れ草の色へ寄せる（形・数・描く回数は同じ）。?k1212gb=0 で前
    ...(/[?&]k1212gb=0(&|$)/.test(globalThis.location?.search || '') ? {} : { bladeMix: 0.85 }),
    flagColors: [0x8a2a22, 0x1e1c1a, 0x7a6c58],   // 泥にまみれた布。白い板に見えないよう白地を汚す（10/28）
    fights: [[FIRST_JOIN.x, FIRST_JOIN.z, 28], [(NARROW.x0 + NARROW.x1) / 2, 0, 26], [TANO.x, TANO.z, 32]],
  },
  // 11/1 merge_1101d：共通の一太刀五割・六割（kaito 11/1 C）はそのまま、この戦だけ刃の一太刀を0.5倍に（刃の後の間は meleeGrace。bot が一太刀・続けての太刀で倒れて負けた）
  // 11/2 oda_bot_1102：田野の段で侍の続けての突きに倒れた（五回に一回）。一太刀を二割に
  // 11/18 クラウド（田野の持ち主 17:45）：act bot 三回とも受けた傷が足軽からほぼ0で「簡単すぎる」（K360⑦ 敵の手加減を外す）。刃の一太刀を五割→六割五分に
  // 11/19 クラウド（田野の持ち主 05:30）：bot に一時の数えを入れて照らすと、受けた傷0の元は二十二太刀すべてが受け流し（見切り）で、命は一度も減っていなかった。
  //   K360⑦（軽くするのは八割まで）に揃え、刃の一太刀を六割五分→八割に
  cutFloor: 0.8,   // 11/8 critic60 田野 14：命の棒が一度も減らないので、一太刀の下限を四割から五割へ戻す
  world: {
    // 守兵の槍も本来の間合いで構え、振りかぶった後に近い相手へ向き直る。
    // 命や一太刀を増やさず、突いて横へ動くだけで反撃が空振りし続けるのを防ぐ。
    closeCombatAssist: true,
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物
    // 日川の瀬（道を横切る浅い所）は飛び石の上でも足を取られる（critic60 田野 25「そのまま走って渡り、遅くならない」）
    wadeSlowAt: (x, z) => (inBrook(x, z) || distToPolyline(x, z, RIVER) < 3.4 ? 0.6 : 1),
    // 12/09 クラウドわ K834：地面の端だけ外へ（tano/wide.js）。谷・川・屋敷・柵の座標は変えない。前の広さでは無し＝今のまま
    ...(TK === 1 ? {} : { groundHalf: TA_HALF, groundSeg: TA_SEG }),
    seed: 15823, noticeRepeatGap: Infinity, moveLim: 230, time: 'day', mood: 'plain', mist: false, fogFar: 440, smokeFogFloor: 300, fogTint: 0x727d65, hazeColor: 0x929b83, mountainHaze: 0.28, wind: [1, 0.15], muddy: 0.1, riverCross: true,
    southSun: false,   // 11/19 K365：南の日（既定）の外。前の日のまま
    // 八十歩の霞で柵と対岸まで白く消さず、描く範囲の内で谷筋を読ませる。
    // 遠景の本数や面数は増やさず、既存の霞の終点だけを百二十歩へ延ばす。
    drawTimeUnitParts: true, // 骨と具足の逆行列を描く時にそろえ、動いた兵の首・笠を地面に取り残さない（25秒の画面に首だけの兵が二つ出た 10/28）。
    battleViewDistance: 120,
    playerHorse: true,   // 11/10 関所の5：組頭以上は自分の馬に乗れる。滝川の軍勢と名のある将は谷道を徒歩のまま（def.noHorse）。
    landmarkViewFar: 190,   // 11/8 陣立ての物見台（百四十歩先）を描く遠さの内へ
    // 早春の落葉樹と常緑の杉を混ぜ、残雪は日陰の斑だけに残す。
    // 携帯でも足場と描く面を同じ格子にする。崖際の兵・岸石が面に埋まるのを防ぐ。
    winter: true, autumn: true, terrainTriangles: true, keepTerrainGrid: true, groundedSlopeRocks: true, softFarNeedles: true, springSnowPatch: true, spreadFalls: true,
    // 肩越し・近い視点でも、描く直前に手前の九点と視点を地面と水面の上へ戻す。
    // 共通の既存処理をこの戦でも使い、切岸の裏から山肌が消えるのを防ぐ。
    terrainContactView: true,
    patchyGround: true, subtleMudRelief: true,
    // 定義済みの土・枯草・沢の色を実際の山肌にも渡す。共通の緑一色へ戻さない。
    slopeForestTint: true,
    // 屋敷の炎は既存の丸く細る舌を使い、壁に貼った三角の板に見える縁を崩す。
    roundedFire: true,
    // 草の絵の丸い窪みも省く。土と泥だけを替えても、道端に同じ輪が残る。
    plainGrassGround: true,
    // 土塊の陰を塊の周りへ限り、谷道に四角い敷板の継ぎ目を出さない。
    softEarthCrust: true,
    // 乾いた土塊は疎らな吹き溜まりへ。全ての升に縁取りのある粒を並べない。
    sparseEarthCrust: true,
    // 道肩の法線が曲がっても模様を圧縮せず、山肌の細い縞を抑える。
    stableSlopeGrain: true,
    // 切岸の草・苔も法線で座標を回さず、細い縞へ圧縮しない。
    stableCliffGrain: true,
    // 露岩も二方向から別々に読み、曲がる斜面で石の模様を細い縞へ縮めない。
    stableRockProjection: true,
    // 谷道の列は歩調を一人ずつずらす。寄せ・敗走の速さは保ち、腿と腰の振れだけを抑える。
    variedMarch: true, strideLimit: 0.8,
    // 槍衾の段は保ち、構えて待つ手元に呼吸と押し返しの小さなずれを添える。
    livingSpearHedge: true, infantryWeight: true, rearSpearSupport: true,
    reachableSpearGrip: true,
    // 本人の周りだけ、既存の押し分けで味方の肩と笠が重なるのを抑える。
    allyPersonalSpace: 1.2,
    // 膝が折れる間をばらし、横斬りでは肩から地へ寝かせ、胴の厚みと落とす槍を支える。
    fallPaceSpread: 0.35, settleSideFalls: true, groundedFalls: true,
    // 遠目の兵も袴と脛の布を保つ。既存の軽い一体形を使い、具足だけ浮かせない。
    wholeInfantrySilhouette: true, completeCrowdLegs: true,
    // 胴が地を打つ時だけ具足の音と低い土粒。川沿いの湿った土を白煙にしない。
    contactFalls: true, wetEarthBursts: true,
    // 杉の枝先と落ちた布の輪郭を崩す。形と材質は既存の共有処理を使う。
    slopeRockFaces: true, rocks: 130,
    // 遠い山へ均等に散らさず、通る道の肩へ同じ数の岩・下草を寄せる。
    rockBands: [{ x: -92, z: -28, w: 42, d: 12 }, { x: -22, z: -26, w: 26, d: 10 }, { x: 48, z: -20, w: 20, d: 8 }],
    undergrowthBands: [{ x: -108, z: -18, w: 28, d: 5 }, { x: -54, z: -20, w: 24, d: 6 }, { x: -8, z: -21, w: 18, d: 6 }, { x: 74, z: -24, w: 20, d: 7 }],
    allySpearSpread: true, layeredNeedles: true, raggedNeedles: true, crumpledFlags: true,
    // 杉の葉房を幹の周りで不ぞろいに重ね、離れた葉の切れ端を並べない。
    // 既存の共有形を使い、本数・材質・毎コマの処理は増やさない。
    brokenNeedleTiers: true, branchTrees: true, branchFoliage: true, slopingNeedleBoughs: true,
    // 杉だけは既存の枝房へ替え、水平に離れた葉の切れ端を減らす。
    // 房を少し起こして重ねる。本数・当たり・材質は共用し、面数は従来以下。
    cedarBoughs: true, cedarBoughPitch: 0.65, cedarBoughWidth: 1.2,
    // 近い杉の葉房に奥行きを付け、横から黒い切り紙に見える面を減らす。
    foldedNeedleCards: true,
    // 高画質でも用意済みの杉の枝房を使う。低画質の形・本数・当たりは変えない。
    nearCedarBranches: true,
    // 中心だけで据えると、急な切岸で岩の腹と接地の陰が宙へ出る。
    // 描く斜面へ腹の縁まで埋め、根草は空からの光で黒い針にしない。
    // 既存の設営時の処理を使い、道の床・当たり・毎コマの処理は保つ。
    rockDrawGround: true, rockBuriedRim: true, curvedRockTufts: true, litRockTufts: true,
    // 横倒しになった岩も、回転後に斜面へ向く腹と縁を埋める。
    rockSlopeContact: true, rockLowerRimContact: true,
    paths: [ROAD, UPPER_ROAD, PEOPLE_PATH], pathWidth: 8, height, moveWay: valleyWay, runnerWay: valleyWay,
    // 道外の急な山肌を歩ける床にしない。川岸だけの下り制限では登りを防げない。
    // 谷道・里の細道は既存の道の判定で通し、ほかの戦へは広げない。
    climbTan: 0.7,
    // 川岸の切岸へ一歩ずつ下り、崖下から戻れなくなるのを防ぐ。
    // 道の上りと柵の開口は保ち、既存の足場判定で急な下りだけを止める。
    maxWalkDrop: 0.9,
    // 歩こうとして二秒止まった時だけ、柵・川・段差を確かめて一歩横へ抜ける。
    blockedEscape: true, blockedEscapeAfter: 2,
    blockedHint: () => '足が止まった。谷道の内で列の脇へ。柵の口は矢印の方じゃ',
    streams: [{ pts: RIVER, w: 3, depth: 2.8 }],
    tint(x, z, h, c) {
      const d = roadDistance(x, z);
      const litter = 0.5 + 0.5 * Math.sin(x * 0.24 + Math.cos(z * 0.19) * 2) * Math.cos(z * 0.31 - x * 0.08);
      // 屋敷の平場は踏まれた土。谷道の草の帯を柵の内へ引き込まない。
      if (inYard(x, z)) {
        c.setRGB(0.33 + litter * 0.025, 0.285 + litter * 0.02, 0.19 + litter * 0.015);
        return;
      }
      // 土の中心は五歩ほど。縁にゆるい曲がりと落葉を混ぜ、道幅を色だけで細める。
      // 兵が通る床・柵の口・川岸の高さや道順は変えない。
      if (d < 16) {
        // 崖道（NARROW）の踏み跡は一間半ほど。谷の広い所と同じ太い土の帯にしない（10/28）。通れる幅は変えない。
        const cliff = Math.max(0, Math.min(1, Math.min(x - NARROW.x0 + 8, NARROW.x1 + 8 - x) / 8));
        const core = 2.5 - cliff * 1.4;
        const edgeAt = 4.8 - cliff * 2.2 + 0.65 * Math.sin(x * 0.075 + z * 0.025);
        let edge = Math.max(0, Math.min(1, (d - core) / (edgeAt - core)));
        edge = edge * edge * (3 - 2 * edge);
        // 道端も早春の枯草色へつなぐ。十六歩の境で緑の帯を切らない。
        // 道の外は枯草の野へ（谷底が一面の砂色の土に見えていた。10/28）。色の緑みで草の割合が決まる。
        const field = Math.max(0, Math.min(1, (d - edgeAt) / 3)) * (0.75 + 0.25 * litter);
        c.setRGB(0.36 - edge * 0.06 - field * 0.04 + litter * 0.035, 0.285 + edge * 0.02 + field * 0.035 + litter * 0.025, 0.20 + edge * 0.005 - field * 0.02 + litter * 0.015);
        return;
      }
      // 大きな土・苔・露岩の斑。近い山肌にも濃淡を残し、緑の一枚壁を避ける。
      // 色は地形を作る時だけ計算し、毎コマの道具や描画を増やさない。
      const patch = 0.5 + 0.5 * Math.sin(x * 0.045 + Math.sin(z * 0.035) * 1.6) * Math.cos(z * 0.055 - x * 0.02);
      const damp = Math.pow(Math.max(0, 1 - Math.abs(Math.sin(x * .19 + Math.sin(z * .07) * 1.3)) * 3.5), 2);
      const earth = Math.max(0, Math.min(1, (patch - 0.35) / 0.45));
      const rock = Math.max(0, Math.min(1, (h - valleyFloor(x, z) - 12) / 20)) * earth;
      let hill = Math.max(0, Math.min(1, (d - 16) / 12));
      hill = hill * hill * (3 - 2 * hill);
      // 早春の山肌は枯れ草と土を基調にし、湿った斑だけ苔色を残す。
      c.setRGB(0.30 + litter * 0.035 + hill * (-0.025 + litter * 0.01 + earth * 0.085 + rock * 0.055 - damp * .055),
        0.305 + litter * 0.025 + hill * (-0.045 + litter * 0.03 - earth * 0.035 - damp * .035),
        0.205 + litter * 0.015 + hill * (-0.005 + litter * 0.02 + earth * 0.04 + rock * 0.045 - damp * .04));
    },
    clear: (x, z) => roadDistance(x, z) < 12 || peopleDistance(x, z) < 12 || Math.hypot(x - TANO.x, z - TANO.z) < 24,
    // 道と里を空け、細枝の林から遠い杉へなだらかにつなぐ。
    // 一律三十六歩で林床まで切ると、斜面に裸の帯が現れる。本数は増やさない。
    // 百五十本のうち六十本を、通る谷の山側の六か所へ振り分ける。
    // 遠山へ散るだけの林を避ける。道・川・里の空地には立てず、通行を保つ。
    // 日川の谷は両側の山肌まで杉と芽吹き前の雑木（裸の谷に見えていた。10/28）。
    trees: Math.round(380 * TA_AREA), clearGroves: true,   // 12/09 K834：広げた面積の分だけ（林の濃さは前のまま）
    groves: [
      { x: -145, z: -30, r: 8, n: 10, kind: 'sugi' },
      { x: -92, z: -36, r: 9, n: 10, kind: 'sugi' },
      { x: -40, z: -32, r: 8, n: 10, kind: 'sugi' },
      { x: 12, z: -32, r: 8, n: 10, kind: 'sugi' },
      { x: 60, z: -42, r: 8, n: 10, kind: 'sugi' },
      { x: 106, z: -65, r: 9, n: 10, kind: 'sugi' },
    ],
    treeDensity: (x, z) => {
      if (peopleDistance(x, z) < 12) return 0;
      let edge = Math.max(0, Math.min(1, (roadDistance(x, z) - 13) / 20));
      edge = edge * edge * (3 - 2 * edge);
      const grove = 0.65 + 0.35 * Math.sin(x * 0.08 + Math.cos(z * 0.06) * 2);
      // 沢筋へ杉を寄せ、乾いた岩棚は空ける。本数と共有の形は保つ。
      const wet = Math.max(0, 1 - Math.abs(Math.sin(x * .19 + Math.sin(z * .07) * 1.3)) * 2);
      return edge * grove * (.45 + wet * .55);
    },
    // 常緑の林は枝先を崩した杉を主にし、裸木は上の専用の林で混ぜる。
    // 同じ本数・共有の形を使い、近い斜面に平たい松の葉の段を並べない。
    sugiAt: () => 1, noBamboo: true, tufts: Math.round(1600 * TA_AREA), tuftTint: 0x80745f, slopeForest: 0.5, cliffRock: 0.42,
    // 手前に足す草も同じ枯草色へ。白い穂だけが発光する帯を残さない。
    nearGrassTint: 0x80745f,
    fleeOut: (x, z, team) => team === 1 && x > 175,
  },
  prelude: false, // この戦の使番と下知で開戦を伝え、共通の待ちを重ねない。
  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    // 返す値だけでなく、命から引く前の傷に補正を掛ける。
    yield 1; { const P = rt.player, td = P.takeDamage, k = rt.def.cutFloor; P.takeDamage = function (a, s) {
      // 11/19 クラウド（田野の持ち主 05:05）：初めて打つ敵の一太刀は「知らせ」を付けた同じコマで判じるので必ず0（描かずの数えで二十五太刀のうち十五太刀）。
      //   武田の侍は一人一太刀が多く、侍の傷が0のままだった。知らせは柵の口と平屋敷の段（11/18 cloud-07 で倒れた所）だけに残し、谷道〜坂は初太刀から通す。
      rt.def.attackWarningDelay = ['fence', 'tano'].includes(rt.flags.dp?.cur?.s?.phase) ? 0.1 : 0;
      const m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow';
      // 11/19 クラウド（田野の持ち主 07:40）：act bot が三回とも受け流し10〜17回で無傷29〜33人（歯ごたえがない）。腕の立つ武田の侍・武将は
      //   同じ手を続けて食わない（関ヶ原 K06 と同じ型）：受け流された組の次の刃は、受け流せず構えで受ける（気力が減り浅い傷・崩れれば入る）。
      //   敵の数・強さ・一太刀の重さは変えない。
      //   07:45 一人一太刀で討たれる侍が多く、同じ者の二の太刀がほぼ無かった（受け流し11〜15回・侍の傷0〜3）→覚えは同じ衆（組）に広げる。
      // 続きの段では足軽も同じ組の受け流しを見て打ち方を変える。初撃と柵までの難しさはそのまま。
      const sk = s && !s.isStruct && !m && (s.type === 'samurai' || s.type === 'busho' || rt.flags.k652m === 'on' && s.type !== 'gun' && s.type !== 'bow'), p0 = rt.stats?.parries || 0, g0 = this.guardT, sg = sk && s.group;
      // 12/05 06:00 UTC クラウド 田野の持ち主（歯ごたえ★：act bot 九本のうち五本で本人へ通った刃0・受け流し5〜10回）：続きの段で本人の命が九割五分より多い間は、
      //   死に物狂いの寄せ（_tanoDesp）の一の太刀も受け流させず構えで受けさせる（浅い傷・気力が減る。一太刀の重さ・数は同じ）
      const fresh = rt.flags.k652m === 'on' && sg?._tanoDesp && this.u?.maxHp && this.u.hp > this.u.maxHp * 0.95;
      const np = sk && (fresh || Math.max(s._tanoParT || 0, sg?._tanoParT || 0) > rt.t) && this.guard;
      if (np) this.guardT = Math.max(g0 || 0, 9);
      const d = td.call(this, s && !s.isStruct && !m ? a * k : a, s);
      if (np && this.guardT === 9) this.guardT = g0;
      // 次の太刀まで間が空いても、同じ組はしばらく受け流しへの対応を忘れない。
      if (sk && (rt.stats?.parries || 0) > p0) { s._tanoParT = rt.t + 30; if (sg) sg._tanoParT = rt.t + 30; }
      return d; }; }
    const F = rt.flags, W = rt.world;
    // 11/1 点付け（田野：25秒で倒れて負けの札）：谷道（侍ばかりの守兵が本人へ寄る段）は、本人へ同時に打ち込むのを二人まで
    //   （共通の既定は四人・player_pressure.js。侍の重い一撃を四方から浴びて開戦二十秒で倒れた）。崖道・柵・屋敷の段は三人まで
    //   （守兵はみな侍で一太刀が重く、四人では bot が八回に六回倒れた）。寄せてくる数・敵の強さは変えない。
    yield 1; tanoLive = typeof WeakRef === 'function' ? new WeakRef(rt) : null;
    if (W.def) Object.defineProperty(W.def, 'playerAtkMax', { configurable: true, get: tanoAtkMax });
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの踏まれた谷の道・倒れた槍と旗・早春の枯れ草（def.timeslip）
    // 本人と兵で同じ切岸の判定を使う。押し合いで外れた兵は既存の足場復帰で戻る。
    // この戦にだけ加え、既存の通行止めも残す。関数は設営時に一度だけ作る。
    yield 1; (W.noClimb || (W.noClimb = [])).push((x, z) => tanoCliffBlocked(W, x, z));
    F.ek = 0; F.ak = 0;
    // 午前の光を谷の向きに合わせる。＋横は東北東、＋奥行きは南南東。
    // 日付は旧暦三月十一日。日の高さ・天気は推定で、史実の確定値ではない。
    // 共通の昼の北寄りの日差しを替え、既存の光と空で同じ方向を使う。
    // 10/31 共通の昼の見え方が始めの5秒に日の向きを戻し、上の向きが効かず、東を向く持ち場で日が真正面の奥（逆光）になって手前の兵が黒い影だった。
    //   見え方を読む所で日を南寄りに回して横から当て、空の返りも少し足す（光の数・影は増やさない）。
    yield* TANO_FIELD.look(rt);   // K651 戦場を建てる所（光・地面の絵・林・道・野の小物・里の家）。武田編 d15 も同じ物を呼ぶ
    // 突きのたびに下向きの傾きが積もるのを、この戦の肩越し視点だけで止める。
    // 自分で見回している間と、狙い・大将の目はそのまま使える。
    yield 1; const player = rt.player, normalCamera = player.updateCamera;
    // この戦の歩行と迂回に同じ川岸の判定を使う。ほかの戦の判定は替えない。
    const normalWalkable = W.walkable;
    W.walkable = function (x, z, y) {
      return tanoBankFoot(this, x, z) && normalWalkable.call(this, x, z, y);
    };
    // 体の押し分けは歩行判定の後に位置を動かす。川岸・切岸を越す分だけ止め、
    // 岸に沿うずれは残す。兵を印へ移したり、敵を消して段を進めたりしない。
    const normalBodies = rt.army.bodies;
    rt.army.bodies = function (u, dt) {
      const x = u.pos.x, z = u.pos.z;
      const safe = u.alive && !u.isStruct && tanoBodyFoot(W, x, z);
      normalBodies.call(this, u, dt);
      if (!safe || tanoBodyFoot(W, u.pos.x, u.pos.z)) return;
      if (tanoBodyFoot(W, u.pos.x, z)) u.pos.z = z;
      else if (tanoBodyFoot(W, x, u.pos.z)) u.pos.x = x;
      else { u.pos.x = x; u.pos.z = z; }
    };
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    const normalStep = player.canStep;
    player.canStep = function (x0, z0, x, z, y) {
      // 小刻みの歩行と兵の押し返しでも、川岸の下りへ入り続けない。
      // 谷道の中央・屋敷・道へ戻る一歩は従来の歩行判定を使う。
      if (z > 0 && !inYard(x, z)) {
        const d = distToPolyline(x, z, ROAD);
        if (d > 6 && d > distToPolyline(x0, z0, ROAD) + 0.000001 &&
            W.heightAt(x, z) < valleyFloor(x, z) - 0.45) return false;
      }
      return normalStep.call(this, x0, z0, x, z, y);
    };
    const normalEscape = player.escapeBlocked;
    player.escapeBlocked = function (vx, vz) {
      const C = F.dp?.cur, p = this.u.pos;
      if (C && !inYard(p.x, p.z) && distToPolyline(p.x, p.z, ROAD) < 8) {
        // 接敵中は残る敵へ、射撃待ちは待機線へ。空の集合点へ押し戻さない。
        const goal = C.seeking ? C.enemyAt : C.waiting ? C.waitAt : C.at;
        const q = valleyWay(rt.army, this.u, goal);
        const angle = Math.atan2(q.x - p.x, q.z - p.z);
        // 入力の向きへ戻る輪を避け、谷道の進む側から列の脇を探す。
        // 柵・川・段差は二十センチずつ共通の判定で確かめる。
        for (let i = 0; i < 5; i++) {
          const a = angle + (i === 0 ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 4);
          for (let d = 1.2; d <= 2.4; d += 0.6) {
            const x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d;
            if (distToPolyline(x, z, ROAD) > 3 || !this.clearWalkTo(x, z, false)) continue;
            let empty = true;
            const y = W.heightAt(x, z);
            for (const other of rt.army.units) {
              if (other === this.u || !other.alive || other.isStruct || Math.abs(other.pos.y - y) >= 1.8) continue;
              if (Math.hypot(other.pos.x - x, other.pos.z - z) < 0.8) { empty = false; break; }
            }
            if (!empty) continue;
            p.set(x, y, z); this.vel.x = this.vel.z = 0;
            return;
          }
        }
      }
      normalEscape.call(this, vx, vz);
    };
    yield 1; const levelLook = new THREE.Vector3();
    player.updateCamera = function (dt, camera) {
      if (!this.overHold && !this.aiming && !this.fpWanted() && this.lookIdle > 0.7) {
        this.pitch = Math.max(-0.28, Math.min(0.22, this.pitch));
      }
      normalCamera.call(this, dt, camera);
      if (this.u.alive && !rt.over && !this.overHold && !(this.overK > 0.01) && !this.aiming && !this.fpWanted() && !(this.fpK > 0.01) && !this.cine && !this.camShot && !(this.introT > 0) && this.lookIdle > 0.7) {
        // 位置は壁・屋根の判定内で決め、ここでは見下ろす角度だけ抑える。
        const eye = camera.position;
        camera.getWorldDirection(levelLook);
        const horizontal = Math.hypot(levelLook.x, levelLook.z);
        if (horizontal > 0.001) {
          levelLook.y = Math.max(-horizontal * 0.22, Math.min(horizontal * 0.22, levelLook.y));
          levelLook.add(eye); camera.lookAt(levelLook);
        }
      }
      // 最期も本人の視点と見回す操作を保つ。屋敷の脇へカメラを強制移動しない。
    };
    // 初鹿野側の遠い谷に後続を置く。近くの実兵と交替せず、総勢にも重ねて加えない。
    // 列の位置・人数は推定。道の幅に収め、川と山腹へ広げない。
    const rearPeople = [];
    yield 1; for (let row = 0; row < 40; row++) {
      yield 1; const x = -228 + row * 1.35;
      const z = x < -190 ? 6 : 6 - (x + 190) / 7;
      for (let col = 0; col < 4; col++) rearPeople.push({
        x, z: z + (col - 1.5) * 1.6, facing: Math.PI / 2,
        k: col === 0 && row % 8 === 0 ? 'banner' : 'spear', flag: 0,
      });
    }
    W.addDistantArmy({ people: rearPeople, x: -202, z: 5, w: 6, d: 54,
      facing: Math.PI / 2, team: 0, mon: 'takigawa', flag: 'takigawa',
      armor: 0x2a2622, seed: 158211, host: false, ownPorters: false });
    // 粗い地形の補間に水面を引かせず、上流から下流へ下る高さをそろえる。
    // 作る時に一度だけ直し、深さの判定も同じ水面を使う。
    yield* TANO_FIELD.yard(rt);   // K651 戦場を建てる所（川の水面・沢・柵・家・幟・陣幕）。武田編 d15 も同じ物を呼ぶ
    F.hist = { valley: 'HIST_A', fence: 'HIST_A', cliffRoad: 'HIST_B', volley: 'GAME_C' };
    // 狭い谷の先手も二間半の長柄へ。三間半の竿が密集して敵と道を隠すのを抑える。
    // 寸法の配分は復元値。人数・兵種・道順は保ち、既存の槍を共用する。
    yield 1; F.front = yield* allyGroupK(rt, { fixed: true, fullStrength: true, name: '滝川の先手の槍', anchor: jinkeiPoint(TANO_ATTACK, TANO_ATTACK.sonae[0]), facing: Math.PI / 2, width: 4, yariRanks: 4, aggro: 9, noAI: true, formation: 'yari' }, tanoAllyDress([uS(6), uA(18, 'naga')], { ...TANO_KIT, flag: 'takigawa' }));
    // 指揮所と後詰も既存の二間半を使う。装備配分は復元値。
    yield 1; F.taki = yield* allyGroupK(rt, { fixed: true, fullStrength: true, name: '滝川一益と近習', anchor: jinkeiPoint(TANO_ATTACK, TANO_ATTACK.sonae[3]), facing: Math.PI / 2, aggro: 4, noAI: true, guardOn: true, formation: 'ring' },
      tanoAllyDress([{ type: 'busho', n: 1, o: { name: '滝川一益', horse: true, invuln: true, hat: 'kabuto_w' } }, uS(8), uA(10, 'naga')], { ...TANO_KIT, flag: 'takigawa' }));
    yield 1; F.taki.leader = F.taki.units.find((u) => u.type === 'busho');
    // 公記で追手を率いるのは滝川。後詰の持ち場を河尻本人の陣と断定しない。
    // 組頭の兵種・人数・下知は保ち、実名の将だけを推定の役名へ替える。
    yield 1; F.kawa = yield* allyGroupK(rt, { fixed: true, fullStrength: true, name: '滝川の後ろの手', anchor: jinkeiPoint(TANO_ATTACK, TANO_ATTACK.sonae[1]), facing: Math.PI / 2, colW: 4, aggro: 12, noAI: true, ai: true, formation: 'column' },
      tanoAllyDress([{ type: 'busho', n: 1, o: { name: '河尻秀隆', horse: true, invuln: true } }, uS(10), uA(29, 'naga')], ODA));   // 二陣は四十人の実兵で道を進み、近くで軽い形に替えない。
    yield 1; F.kawa.leader = F.kawa.units.find((u) => u.type === 'busho');
    F.taki.leader.allyOk = true; F.kawa.leader.allyOk = true;
    F.tgun = yield* allyGroupK(rt, { fixed: true, fullStrength: true, name: '滝川の鉄砲組', anchor: jinkeiPoint(TANO_ATTACK, TANO_ATTACK.sonae[2]), facing: Math.PI / 2, width: 3, ranks: 2, aggro: 6, noAI: true, order: 'hold' }, tanoAllyDress([{ type: 'gun', n: 6 }], { ...TANO_KIT, flag: 'takigawa', flagScale: 0.55 }));
    F.oda = [F.front, F.tgun, F.taki, F.kawa];
    // 長い後列が曲がり角で先頭を待たせ続けないよう、歩く列を詰める。
    // 槍兵三人が持ち場に着けば構え、後列も歩いて追いつく。
    yield 1; for (const g of F.oda) { g.spacing = 1.7; g.rankSpacing = 1.1; }
    // 横を広げた分だけ前後を詰めると笠と腕が重なる。先手の列間は一歩以上残す。
    // 人数・道幅・到着を待つ人数は保ち、後列だけに歩く余地を作る。
    // 接敵中は共通の処理で横も縦も詰まるため、後列の間をもう半歩残す。
    F.front.spacing = 2; F.front.rankSpacing = 1.7;
    // 後詰も接触時の横幅が一歩を下回らないようにする。先手への加勢と人数は保つ。
    F.kawa.spacing = 2; F.kawa.rankSpacing = 1.5;
    F.front.arriveCount = 3; F.kawa.arriveCount = 3;
    // 11/19 クラウド（田野の持ち主 01:35）：描かずの数えで、谷道の初めから坂の段まで（〇〜三百十秒）後ろの手は列の伸び（持ち場から最も離れた者）が二十〜七十歩で、
    //   「遅れを待つ」が一度も解けずに三百秒続き（_waitT 0→156）、半秒ごとに持ち場を組み直しながら七割の歩みで這っていた。先手も二十秒余り待ち続けた。
    //   谷道の縦隊は伸びるのが当たり前（木ノ芽峠の縦隊と同じ g.tailTol）。初めから先手は十二歩・後ろの手は十八歩の伸びを許す。
    F.front.tailTol = 12; F.kawa.tailTol = 18;
    // 射手全員の後列待ちで合図を逃さない。先の二人が着けば射線を確かめる。
    F.tgun.arriveCount = 2;
    // 道順と将の下知は保ち、到着した先手と後詰の無名兵だけが隙へ寄せる。
    F.front.frontlineMobilize = true; F.kawa.frontlineMobilize = true;
    // 11/18 クラウド（田野の持ち主・⑥初めての目）：始まりの肩越しで、先手が三十歩先の霞と道の曲がりに隠れ、谷道に兵が一人も映らなかった。
    //   先手と鉄砲組を本人（-110）の前へ寄せ、最初の一枚に滝川の列を入れる。人数・道順は保つ。
    yield 1; placeGroup(rt, F.front, -88, 0);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    placeGroup(rt, F.tgun, -100, -4);
    // 本陣は谷道の入口（初鹿野の側）。陣幕と床几、旗本が囲む。
    // 11/19 クラウド（田野の持ち主 03:40）：本陣の陣幕が谷道の真ん中（z -6.5〜2.5）に立ち、口は川の側だけ。描かずの数えで後ろの手の四〜六人が幕の内に閉じ込められ
    //   三十秒以上（-141 で）動けず、組の真ん中を三十〜五十歩後ろへ引いて、坂と柵の段の「後ろの手の遅れ」と待ちの元になっていた。
    //   本陣は道の山側の脇（z -16〜-7）へ寄せ、口を道へ向ける。谷道は縦隊が通れるまま空ける。
    yield 1; rt.scene.add(jinCamp(W, -146, -11.5, { w: 12, d: 9, gap: 4, mon: 'takigawa', people: false, noUma: true }));
    yield 1; placeGroup(rt, F.taki, -146, -9);
    F.taki.order = 'hold'; F.taki.anchor = { x: -146, z: -9 };
    placeGroup(rt, F.kawa, -118, 0);
    // 崖道は三列の幅しかない。先手の槍二十四人と組の三十人が同じ所で斬り合うと、笠と胴が重なって一枚に潰れて見えた
    // （10/29 点検表9：左の列が重なって潰れて見える）。この谷の組は二十人までにし、組の横と前後に一歩半の間を残す。
    // 18:10 採点でも手前の斬り合いが重なって潰れて見えた。崖道の組は十四人までに。
    const n = Math.min(14, RANKS[rt.G.rank || 0].squad || 0);
    if (n) rt.makeSquad({ x: -86, z: 0 }, Math.PI / 2, [{ kind: 'spear', n }]);
    yield 1; for (const g of rt.squadGroups || []) { g.spacing = 2.4; g.rankSpacing = 1.6; }
    // 斬り合いの組が道の真ん中に固まって重なった（10/29 採点9）。先手と組の横の間を広げ、左右へ散らして並べる。
    F.front.width = 6; F.front.spacing = 2.3;
    // 守る兵は初めから地形に置く。共通の増援処理で背後へ出し直さない。
    // 守兵も接触時に肩と兜が重ならない間を残す。三列の崖道の幅には収める。
    // 守兵三十九人には護衛も含む。共通の護衛補充で侍四十一人を増やさず、次の持ち場も早く呼び出さない。
    const guard = kStep(function* (name, slot, list, width = 6) { return  yield* enemyGroupK(rt, { fixed: true, noAI: true, noRetinue: true, guardOn: true, faction: 'takeda', name, anchor: jinkeiPoint(TANO_DEFEND, TANO_DEFEND.sonae[slot]), facing: -Math.PI / 2, order: 'hold', width, spacing: 2, rankSpacing: 1.5, aggro: 5, morale: 100, noRout: true, fleeDir: { x: 1, z: 0 }, formation: 'yari', yariRanks: 3 }, tanoGuardDress(list)); });
    yield 1; F.defenders = [
      (yield* guard.k('谷道の武田勢', 0, [uS(6), ...tanoChugen(8)], 8)),
      (yield* guard.k('谷道の後ろの侍', 1, [uS(8), ...tanoChugen(8)], 8)),
      // 11/4 jin：下手の四郎作の崖道は、勘気を解かれず駆け付けた小宮山友晴が守って討死した所（史跡の案内）。
      (yield* guard.k('小宮山友晴の衆', 2, [{ type: 'busho', n: 1, o: { name: '小宮山友晴', horse: false, hat: 'kabuto_m' } }, uS(8)], 5)),
      // 11/18 クラウド k365-26（田野の濃さ・act bot 171秒で四分に届かない）：柵の十人を六人と、崖道の先の坂で待つ安倍宗貞と三人に分ける。四十一人は変えない
      // 12/19 16:25 UTC クラウド 田野の持ち主（関所 T=600 ✕ 点35：描かずの見張りで崖道〜屋敷の段（230〜400秒）に生きて立つ敵は柵六・安倍七・土屋六の十五〜二十人だけ＝百m の内の敵 3〜9・敵が少ない 95〜100%）：
      //   侍分四十一人は変えず、谷道の組と同じく中間の槍（tanoChugen）を柵に十人・坂の安倍の衆に六人足す（柵八人の関所 T=600：坂の段 敵24・斬16・少0%／柵の段 敵12 で少100%→十人）。土屋の段（本人が囲まれた 12/19 0955）は変えない。?k1219fz=0 で前
      (yield* guard.k('田野の柵を守る侍', 3, [uS(6), ...(K1219FZ ? tanoChugen(10) : [])], 7)),
      // 土屋昌恒は最後まで勝頼のそばで戦った（屋敷の奥の守り）。
      // 11/17 クラウド（journey ④）：土屋は屋敷の口から矢で一人ずつ射落とし、矢が尽きて斬り込む。供の五人のうち二人を弓に（人数は変えない）。
      (yield* guard.k('土屋昌恒の衆', 4, [{ type: 'samurai', n: 1, o: { name: '土屋昌恒', horse: false, hat: 'kabuto_m', weapon: 'sword' } }, uS(3), { type: 'bow', n: 2 }], 4)),
      // 11/18 クラウド（田野の持ち主 09:36）：「矢は尽きた」と言って斬り込む土屋が槍を持っていた。片手千人斬りの伝え（journey ④「太刀で斬り込む」）に合わせ太刀に。
    ];
    // 奥の六人は柵が落ちるまでは屋敷の控え。守兵三十九人と父子で四十一人。
    yield 1; placeGroup(rt, F.defenders[4], 134, -8);
    // k1227fp 12/27 18:50 UTC クラウド 田野の持ち主（K1497・act bot --mobile 描かず 1828 の POSLOG：坂の段（245〜305秒）の間に本人と先手が柵の前（x 90〜104）まで出て、
    //   柵の十二人のうち九人を坂の段のうちに討ち、柵の段は三人で始まり『鳥居畑の柵の口へ攻め込め』が零〜一秒で締まっていた）：
    //   柵の組も安倍・殿と同じく、柵の段になるまでは的にせず刃も通さない（人数・湧き・出し入れ・描く物は同じ・?k1227fp=0 で前・紙 docs/specs/tano_1227fp.md）
    if (!K1227FP_OFF) for (const u of F.defenders[3].units) { u.noTarget = true; u.invuln = true; }
    // k1227fp2 12/27 21:40 UTC クラウド 田野の持ち主（1848：崖道の段に守られた柵の侍が本人まで寄って斬り続け、崖道の段が二十分止まった）：
    //   noAI でも兵ごとの『近い敵と必ず打ち合う（十五m）』が効くので、守る間は打ち合いの間合いを切る（noEngage・aggro 0）。柵の段の始めで戻す。
    if (!K1227FP_OFF) { const g3 = F.defenders[3]; g3._fpAggro = g3.aggro; g3.aggro = 0; g3.noEngage = true; }
    // k0102fd 01/02 08:20 UTC クラウド 田野の持ち主（act bot --mobile 描かず 0757 の364秒〔倒れ〕：崖道の段（小宮山の残り一人）で本人が (71,7) に詰まり、
    //   受けた傷 223 のうち 137 が守られた柵の侍〔noTarget・invuln＝本人は斬り返せない〕の突き（距 1）。noEngage でも共通の『持ち場へ戻る道で 2.6m 内の敵を的にする』が効く）
    //   → 守る間は柵の組の本人への刃を 0 にし、本人を的にしたら外す（柵の段の始めで戻す・人数・湧き・出し入れ・描く物は同じ・?k0102fd=0 で前・紙 docs/specs/tano_0102fd.md）
    if (!K1227FP_OFF && !K0102FD_OFF) { const g3 = F.defenders[3]; g3._fdDmp = g3.dmgMultPlayer; g3.dmgMultPlayer = 0; F._fdG = g3; }
    // k0102kg 01/02 08:30 UTC 同じ持ち主（act bot 0803-2・0806：『四郎作の崖道で小宮山友晴の衆を破れ』が一秒で締まる＝崖道 (22,2) は控えの段の印 (8,0) から十四m で、
    //   前の段の斬り合いで小宮山の衆が段の前に討たれていた（K1497 任務は本人がやらないと進まない）。0757 は段の始めから 12/13 で、小宮山一人を二百秒探した）
    //   → 小宮山の衆も柵の組と同じく、崖道の段になるまでは的にせず刃も通さず、打ち合わず本人を斬らない（段の始めで戻す・人数・湧き・出し入れ・描く物は同じ・?k0102kg=0 で前）
    if (!K0102KG_OFF) { const g2 = F.defenders[2]; for (const u of g2.units) { u.noTarget = true; u.invuln = true; } g2._kgAggro = g2.aggro; g2.aggro = 0; g2.noEngage = true; g2._kgDmp = g2.dmgMultPlayer; g2.dmgMultPlayer = 0; F._kgG = g2; }
    // 鳥居畑の坂の守り：安倍加賀守宗貞は田野で討死した勝頼の近臣。坂の段になるまでは的にしない（段は下の steps）
    yield 1; F.abe = yield* enemyGroupK(rt, { fixed: true, noAI: true, noRetinue: true, guardOn: true, faction: 'takeda', name: '安倍宗貞の衆', anchor: { x: 64, z: -3 }, facing: -Math.PI / 2, order: 'hold', width: 4, spacing: 2, rankSpacing: 1.5, aggro: 5, morale: 100, noRout: true, fleeDir: { x: 1, z: 0 }, formation: 'yari', yariRanks: 2 },
      // 11/19 クラウド（田野の持ち主 02:45・③太い塊）：描かずの数えで坂の段に立つ安倍の衆が二人だけ（四人の組・十二〜二十秒で崩れ、先手が坂へ着く前に段が済む）。
      //   安倍加賀守は鳥居畑で踏み止まって討死した勝頼の近臣。坂の上の槍衾を七人に（一つの組が四人以上だと騎馬へ替わるので三人ずつに分ける）。
      tanoNoteWant(F._tw = {}, tanoGuardDress([{ type: 'samurai', n: 1, o: { name: '安倍宗貞', horse: false, hat: 'kabuto_m', weapon: 'spear', reach: 3.4 } }, uS(3), uS(3), ...(K1219FZ ? tanoChugen(6) : [])])));
    yield 1; placeGroup(rt, F.abe, 64, -3);
    for (const u of F.abe.units) { u.noTarget = true; u.invuln = true; }
    // 12/28 00:20 UTC クラウド 田野の持ち主（act bot --mobile の『名のある将』：2134 は安倍宗貞を味方が六十m 先で百二十四秒待って討ち、0004 は五十一m・百六十四秒。
    //   POSLOG 0014-3：崖道の段で命が八まで減った本人が x −28 まで退いて息を継ぎ、坂の段の始め (−16,−3) は安倍の八十m 外＝共通の heroFinishCap の待ち（八十m 内・百二十秒）の外で味方が討っていた）
    //   → 坂の段の大将・安倍宗貞だけ、とどめを本人に残す間合いを百五十m・待ちを百八十秒（四十m 内と同じ）に（共通の heroReach・heroWaitS・高遠の諏訪と同じ手）。秒で切れるので段は止まらない。
    //   人数・湧き・強さ・出し入れ・描く物は触らない。?k1228ab=0 で前
    if (!/[?&]k1228ab=0(&|$)/.test(globalThis.location?.search || '')) for (const u of F.abe.units) if (u.name === '安倍宗貞') { u.heroReach = 150; u.heroWaitS = 180; }
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    F.defenders.push(F.abe); F.abe._tanoWant = F._tw._tanoWant;
    // 12/12 18:53 UTC クラウド 田野の持ち主（act bot --mobile 描かず 1837：崖道（小宮山・九人）と坂（安倍・七人）の二つの段の七十秒で本人の討ち1＝味方の先手と組が先に討った）：
    //   この二つの組は本人でない刃に二倍固い（共通の defMultNpc・人数と本人への強さは同じ・?k1212km=0 で前）
    if (!/[?&]k1212km=0(&|$)/.test(globalThis.location?.search || '')) { F.defenders[2].defMultNpc = 2; F.abe.defMultNpc = 2; }
    // 天目山へ落ちる勝頼の殿（司令塔 11/18：勝頼を追う山道の追撃と、殿の小勢を崩す段）。段になるまでは谷道で控え、的にしない
    yield 1; F.oiG = yield* enemyGroupK(rt, { fixed: true, noAI: true, noRetinue: true, guardOn: true, faction: 'takeda', name: '天目山へ落ちる武田の殿', anchor: { x: -24, z: 0 }, facing: -Math.PI / 2, order: 'hold', width: 3, spacing: 2, rankSpacing: 1.5, aggro: 5, morale: 100, noRout: true, fleeDir: { x: 0, z: -1 }, formation: 'yari', yariRanks: 2 },
      tanoNoteWant(F._tw = {}, tanoGuardDress([uS(10), ...tanoChugen(10)])));
    placeGroup(rt, F.oiG, -24, 0);
    for (const u of F.oiG.units) { u.noTarget = true; u.invuln = true; }
    yield 1; F.defenders.push(F.oiG); F.oiG._tanoWant = F._tw._tanoWant;
    // 殿の二の手：一の手が崩れると、谷道の奥から十人が引き返して斬り込む（段は下の steps）
    F.oiG2 = yield* enemyGroupK(rt, { fixed: true, noAI: true, noRetinue: true, guardOn: true, faction: 'takeda', name: '殿の二の手', anchor: { x: -14, z: 0 }, facing: -Math.PI / 2, order: 'hold', width: 3, spacing: 2, rankSpacing: 1.5, aggro: 5, morale: 100, noRout: true, fleeDir: { x: 1, z: 0 }, formation: 'yari', yariRanks: 2 },
      tanoNoteWant(F._tw = {}, tanoGuardDress([uS(10), ...tanoChugen(10)])));
    yield 1; placeGroup(rt, F.oiG2, -14, 0);
    for (const u of F.oiG2.units) { u.noTarget = true; u.invuln = true; }
    F.defenders.push(F.oiG2); F.oiG2._tanoWant = F._tw._tanoWant;
    // 11/18 クラウド k365-26（司令塔：一番薄い戦から一段上げる・K306 の物見の場面）：谷道を下りて来た武田の物見六人。勝頼の居所を守る最後の目。段になるまでは的にしない
    F.mono = yield* enemyGroupK(rt, { fixed: true, noAI: true, noRetinue: true, guardOn: true, faction: 'takeda', name: '谷道の武田の物見', anchor: { x: -44, z: 1 }, facing: -Math.PI / 2, order: 'hold', width: 3, spacing: 2, rankSpacing: 1.5, aggro: 5, morale: 100, noRout: true, fleeDir: { x: 1, z: 0 }, formation: 'yari', yariRanks: 2 },
      tanoNoteWant(F._tw = {}, tanoGuardDress([uS(6), ...tanoChugen(6)])));
    yield 1; placeGroup(rt, F.mono, -44, 1);
    for (const u of F.mono.units) { u.noTarget = true; u.invuln = true; }
    F.defenders.push(F.mono); F.mono._tanoWant = F._tw._tanoWant;
    // 死に物狂いの近臣は具足も厚い。一太刀で崩れず、段ごとの押し合いを本人と味方で分ける（11/18 クラウド k365-26・田野の濃さ）
    // 11/17 クラウド（田野の持ち主）：×2 では act bot に「一人倒すのに何度も突かされる」（平均6.2突き）が出た。×1.7 に。
    // 11/18 クラウド（田野の持ち主・00:50）：段が九つになり ×1.7 でも平均6.6突き（物差しは六まで）。×1.5 に。
    // 11/19 K365（司令塔：雑兵の強さの外れ値を全戦の並みに）：全63戦を照らすと田野の侍の命が平均194（並は75〜120・強い戦でも120前後）で飛び抜け、
    //   中学生 bot は討ち取り1だった。守りの命の倍を外す（×1.0）。強さは土屋昌恒一人（命×1.8・太刀×1.6）で残す
    const TANO_HP = 1.0;
    yield 1; for (const g of F.defenders) for (const u of g.units) if (u.type !== 'busho') { const base = u.maxHp || u.hp; u.hp *= TANO_HP; u.maxHp = base * TANO_HP; }
    // 11/18 クラウド（田野の持ち主・03:55）：journey「命が一度も減らない → 土屋・小宮山を強く」・act bot「簡単すぎる・もっと強い奴と斬り合いたい」（受けた傷34）。
    //   片手千人斬りの土屋昌恒一人だけ、太刀を一・六倍・命を一・八倍に（ほかの守りは×1.5のまま＝平均の突き数は増やさない）。
    for (const u of F.defenders[4].units) if (u.name === '土屋昌恒') { const base = (u.maxHp || u.hp) / TANO_HP; u.hp = u.maxHp = base * 1.8; u.dmg *= 1.6; }
    yield 1; for (const u of F.defenders[4].units) { u.noTarget = true; u.invuln = true; }
    // 父子二人も四十一人に含める。屋敷の奥に近習を置き、討ち取りの的にしない。
    // 居所は三人だけ。自動で足される護衛まで見届けの条件に含めると、庭の印へ着いても結末が始まらない。
    yield 1; F.principals = yield* enemyGroupK(rt, { fixed: true, noAI: true, noRetinue: true, faction: 'takeda', name: '武田父子の居所', anchor: { x: 138, z: -6 }, facing: -Math.PI / 2, aggro: 0, noRout: true, stay: true, formation: 'column', civ: true },
      tanoGuardDress([{ type: 'busho', n: 1, o: { name: '武田勝頼', horse: false, flagScale: 1.4, noTarget: true, invuln: true } }, { type: 'samurai', n: 1, o: { name: '武田信勝', horse: false, noTarget: true, invuln: true } },
        // 紙（battle_events_1101）：勝頼の妻・北条夫人も田野で果てる。小袖の姿（はなと同じ作り）。
        { type: 'samurai', n: 1, o: { name: '北条夫人', horse: false, noTarget: true, invuln: true, weapon: 'sword', kosode: 1, kosodeCol: 0x6a4a5a, hat: 'none', flag: null, haori: 0, sode: false, kote: 0, menpo: 0 } }]));
    // 隊だけでなく三人本人も非戦闘扱いにする。父子が近くの敵へ斬りかかり、
    // 庭の印から十二歩より遠くへ離れて見届けが止まるのを防ぐ。父子の兵数は force で数える。
    // 非戦闘・待機だけでは武将の判断が残り、父子が供の後ろへ下がり続ける。
    // 三人の居所を保ち、庭の印へ着けば壁越しでなく最期を見届けられるようにする。
    yield 1; for (const u of F.principals.units) { u.civ = true; u.stay = true; u.keep = true; }
    // 12/05 04:50 UTC クラウド 田野の持ち主（act bot --mobile 描かず 0432・0440 の足跡）：土屋の段が済む時の「残りを崩す」（b_depth の routAll）が
    //   居所の組の不退転も外し、続きの段の始め（tokugawa_more.js の「元の戦の敵は退く」）が組を逃がして、勝頼・信勝・北条夫人（不死身）が
    //   続きの段の間ずっと谷を逃げ回っていた（逃げて二百五十秒・本人の二十五m 内）。居所の組だけは崩れず庭に留まる（最期の場の流れはそのまま）。
    Object.defineProperty(F.principals, 'noRout', { configurable: true, get: () => true, set: () => {} });
    F.principals.keepOnWin = true;
    // 無名の侍の呼び名は仮名。本人と同じ名を避け、実名の土屋は保つ。
    const names = ['源六', '平八', '彦七', '新八', '又六', '弥三郎', '喜助'];
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; for (const g of F.defenders) for (const u of g.units) {
      u.duelDone = true;
      if (!u.name) {
        let n = u.id % names.length;
        if (names[n] === rt.G.name) n = (n + 1) % names.length;
        u.nanori = `武田が家来、${names[n]}なり！`;
      }
    }
    for (const g of rt.army.groups) if (g.team === 0 && !g.civ) {
      g.noRout = true;
      if (g.isPlayerSquad) { g.spacing = 2; g.rankSpacing = 1.5; g.width = 3; }
    }
    rt.setPhase('brief');
    yield 1; rt.obj('main', tano.missions[0], 'main');
    rt.banner('谷の奥に、武田の最後の旗', '勝頼父子は田野の屋敷にいる');
    rt.say('滝川の組頭', '殿（滝川一益）の下知じゃ。前の旗へ続け。川へ下りず、谷道の敵を押せ', 4);
    // 紙：勝頼は新府城を焼いて逃れ、頼った小山田信茂に拒まれ、天目山を目指して田野へ。小山田は織田へ降り、後ろに控える。
    rt.after(2, () => { if (!F.briefSkipped && !F.ending && !rt.over) rt.say('使番', maeKatta(rt, 'takato') ? 'おぬしらが高遠を破り、勝頼は新府に火をかけて逃げた。小山田にも笹子で拒まれたそうじゃ' : '勝頼は新府の城に火をかけて逃げた。頼った小山田にも笹子で拒まれたそうじゃ', 4.5); });
    rt.after(8, () => { if (!F.briefSkipped && !F.ending && !rt.over) rt.say('使番', '勝頼は天目山を目指して田野へ。信忠様の下知じゃ、逃すな', 4); });
    // K1444（史実の照らし 12/25）：小山田信茂は田野の織田の陣にいない（3月24日に甲府で処刑されたとする説が広い。kotobank「小山田信茂」・甲府市の案内）。同じ所は滝川の後詰が控える。?k1444s=0 で前
    yield 1; F.oyamada = k1444s()
      ? evPerson(rt, 0, '滝川の後詰の組頭', { x: -96, z: 6 }, Math.PI / 2, { calm: true, guard: 3, g: { faction: 'oda' }, gname: '滝川の後詰' })
      : evPerson(rt, 0, '小山田信茂', { x: -96, z: 6 }, Math.PI / 2, { calm: true, guard: 3, g: { faction: 'takeda' } });
    rt.after(5, () => this.valley(rt));
    // 12/05 13:55 UTC クラウド（田野の持ち主・⑥写真 1332_1）：話の五秒の間に馬の本人が止まった先手を追い越し、人の居ない谷道を一人で駆けた。
    //   本人が動き出したら（一秒目から）話の終わりを待たずに進み太鼓を打ち、先手を駆け足で動かす（話の続きの台詞はそのまま流れる）
    yield 1; for (const k of [1, 2, 3, 4]) rt.after(k, () => {
      const u = rt.player?.u;
      if (!F.started && u && u.pos.x > (F.spawnX ?? u.pos.x) + 3) this.valley(rt);
    });
    F.spawnX = rt.player?.u?.pos?.x;
  },
  valley(rt) {
    const F = rt.flags;
    if (F.started || F.ending || rt.over || !rt.player.u.alive) return;
    F.started = true;
    // 初めからいる守兵と到着で進める。果たせない任務は失敗として閉じる。
    const steps = [
      // 12/05 14:05 UTC クラウド（田野の持ち主・⑥写真の携帯の見なし t=4）：印（−62歩）が先手の頭（−85歩）より二十三歩先にあり、
      //   馬の本人が先手を追い越して人の居ない谷道で一人「合流」していた。合流の印は先手の頭に置く（物見の段からは今まで通り）
      { phase: 'approach', kind: 'move', at: JOIN_AT, label: '谷道の先手', text: tano.missions[0] },
      // 11/18 クラウド k365-26（田野の濃さ）：右上の目標は五つのまま（m＝目標の番号）、段を七つに。下手の一の手と控えを順に、崖道の先の坂に安倍宗貞の衆
      // 司令塔 11/18：勝頼を追う谷道の追撃。天目山へ落ちる一行の殿が谷道を塞ぐ（屋敷の東は柵で閉じ、北の裾は急なので、合流の先の谷道に置く）
      { phase: 'oi', kind: 'hold', at: { x: -48, z: 1 }, guards: [8], m: 0, label: '武田の物見', text: '谷道を下りて来た武田の物見を払え', head: '谷道を下りて来た武田の物見を払え' },
      { phase: 'oi', kind: 'hold', at: { x: -32, z: 1 }, guards: [6], m: 1, label: '谷道の殿', text: '天目山へ落ちる勝頼の殿を、谷道で崩せ', head: '天目山へ落ちる勝頼の殿を、谷道で崩せ' },
      { phase: 'oi', kind: 'hold', at: { x: -20, z: 0 }, guards: [7], m: 1, label: '殿の二の手', text: '引き返して来た殿の二の手を崩せ', head: '引き返して来た殿の二の手を崩せ' },
      { phase: 'valley', kind: 'hold', at: { x: -8, z: 0 }, guards: [0], m: 1, label: '四郎作の下手', text: tano.missions[1] },
      { phase: 'valley', kind: 'hold', at: { x: 8, z: 0 }, guards: [1], m: 1, label: '四郎作の控え', text: tano.missions[1] },
      { phase: 'narrow', kind: 'hold', at: { x: 22, z: 2 }, guards: [2], m: 2, label: '四郎作の崖道', text: tano.missions[2] },
      { phase: 'saka', kind: 'hold', at: { x: 62, z: -3 }, guards: [5], m: 2, label: '鳥居畑の坂', text: '鳥居畑の坂で安倍宗貞の衆を破れ', head: '鳥居畑の坂で安倍宗貞の衆を破れ' },   // 11/18 クラウド（田野の持ち主・06:00）：240秒の写真で右上が「四郎作の崖道で小宮山友晴の衆」なのに目の前の名札は安倍宗貞（坂の段）。場所と名をそろえる
      { phase: 'fence', kind: 'fight', at: { x: 98, z: 0 }, guards: [3], m: 3, label: '鳥居畑の柵の口', text: tano.missions[3] },
      { phase: 'tano', kind: 'hold', at: { x: 132, z: -8 }, guards: [4], m: 4, label: '田野の平屋敷', text: tano.missions[4] },
    ];
    // 手当てができる命の六割未満に合わせる。六割台で退いて待ち続けない。
    F.dp = { on: true, i: -1, steps, ctx: { friends: () => F.oda, routeFight: true, botTreatAt: 0.6, botSeek: 100, botSeekHold: true,
      // 手当てへ退く時も谷の曲がりと西の柵口を通す。
      // 味方の背後でも、川底・切岸を休む場所に選ばない。
      withdrawWay: valleyWay,
      botBackAllowed: (b, x, z) => (inYard(x, z) || distToPolyline(x, z, ROAD) <= 6) &&
        b.world.slopeTan(x, z) <= 0.7 && b.world.walkable(x, z, b.world.heightAt(x, z)),
      // 次の持ち場の近くを通るだけでは追い始めない。本人への打ち込みには応じる。
      // 屋敷では勝利判定と同じく、遠く後ろに残った守兵を追い戻らない。
      botFoeAllowed: (u) => (F.dp.cur.s.phase === 'tano' ? F.defenders : F.dp.cur.groups).includes(u.group) &&
        (F.dp.cur.s.phase !== 'tano' || rt.player.u.pos.x < 100 || u.pos.x > rt.player.u.pos.x - 30) ||
        Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) < 4.4 &&
        (u.atk?.target === rt.player.u || u.swing && !u.swing.done && u.swing.target === rt.player.u ||
          u.charging && u.target === rt.player.u),
    }, cur: null };
    this.next(rt);
  },
  next(rt) {
    const F = rt.flags, D = F.dp, s = D.steps[++D.i];
    rt.unmark('dp'); rt.unmark('tanoEnemy'); rt.unzone('dp');
    if (!s) { D.on = false; this.win(rt); return; }
    const groups = (s.guards || []).map((i) => F.defenders[i]);
    // k1227fp：柵の段になったら柵の組を的に戻す（fighting は noTarget を数えないので、段の決めより先に外す）
    if (s.phase === 'fence' && !K1227FP_OFF) for (const g of groups) if (g) {
      for (const u of g.units) { u.noTarget = false; u.invuln = false; }
      if (g.noEngage && g._fpAggro !== undefined) { g.noEngage = false; g.aggro = g._fpAggro; g._fpAggro = undefined; }
      if (F._fdG === g) { g.dmgMultPlayer = g._fdDmp; F._fdG = null; }
    }
    // k0102kg：崖道の段になったら小宮山の衆を的に戻す（段の決めより先に外す）
    if (s.phase === 'narrow' && F._kgG) { const g = F._kgG; for (const u of g.units) { u.noTarget = false; u.invuln = false; } g.noEngage = false; g.aggro = g._kgAggro; g.dmgMultPlayer = g._kgDmp; F._kgG = null; }
    // k1227rf：削られた持ち場の組を、本人から六十m より遠い段の始めに立て直す（物見・殿・二の手は合流の段・坂の安倍は下手の段）
    if (s.phase === 'approach') for (const g of [F.mono, F.oiG, F.oiG2]) tanoRefill(rt, g);
    if (s.phase === 'valley' && s.guards?.[0] === 0) tanoRefill(rt, F.abe);
    // 12/25 22:20 UTC クラウド 田野の持ち主（K1497「易しすぎにしない」・act bot 2011 の任務の流れ：殿の二の手 八秒・鳥居畑の坂 八秒・物見 十一秒で
    //   本人が着く前に先手の刃だけで段が締まっていた）：物見・殿・下手・坂の段の守兵も、崖道と安倍の衆（k1212km）と同じく本人でない刃に二倍固くし、
    //   本人が着いて自分で斬らねば進まないようにする（人数と本人への強さは同じ・百五十秒の落としもそのまま・?k1225tn=0 で前）
    // 12/26 10:20 UTC 同（act bot 1001〜1009-2 の五本：鳥居畑の柵の口は二十五〜四十秒・十人のうち本人の討ち 2〜5・残りは先手の刃で締まる）：柵の十人も本人でない刃に二倍固く（本人への強さ・人数・湧き・出し入れ・描く物・二百四十秒の落としは同じ・?k1226wf=0 で前）
    if (!/[?&]k1225tn=0(&|$)/.test(globalThis.location?.search || '') && (s.phase === 'oi' || s.phase === 'valley' || s.phase === 'saka' || s.phase === 'fence' && !/[?&]k1226wf=0(&|$)/.test(globalThis.location?.search || ''))) for (const g of groups) if (g) g.defMultNpc = Math.max(g.defMultNpc || 1, 2);
    // 12/26 02:45 UTC クラウド 田野の持ち主（K1497・act bot 0221「80回突いて80回当たり・ちょっと簡単すぎ・もっと強い奴と」・殿の二の手 五秒・鳥居畑の坂 四秒で本人の刃だけで締まる）：
    //   物見・殿・下手・坂の守兵の名の無い兵は、本人の刃にも一・五倍固く（天目山へ落ちる勝頼の最後の近習＝一歩も退かない侍）。兵の数・湧き・出し入れ・描く物と、本人が受ける刃は触らない（?k1226tp=0 で前）
    // 12/26 10:20 UTC 同（act bot 1001：四郎作の崖道 213→221秒＝八秒・本人の討1 で締まる）：崖道の小宮山友晴の衆も本人の刃に一・五倍固く（?k1226wn=0 で前）
    if (!/[?&]k1226tp=0(&|$)/.test(globalThis.location?.search || '') && (s.phase === 'oi' || s.phase === 'valley' || s.phase === 'saka' || s.phase === 'narrow' && !/[?&]k1226wn=0(&|$)/.test(globalThis.location?.search || ''))) for (const g of groups) if (g && g.defMultPlayer == null) { g.defMult ||= 1; g.defMultPlayer = g.defMult * 1.5; }
    // 12/26 05:55 UTC クラウド 田野の持ち主（K1497・act bot 0549 の任務の流れ：鳥居畑の坂 116→122秒＝六秒で本人の刃だけで締まる・『ちょっと簡単すぎ』）：
    //   坂の上で槍衾を組む安倍宗貞の衆（鳥居畑で一歩も退かず討死した勝頼の近臣）だけ、本人の刃に一・五倍→二倍固く。兵の数・湧き・出し入れ・描く物と本人の受ける刃は触らない（?k1226sk=0 で前）
    if (!/[?&]k1226sk=0(&|$)/.test(globalThis.location?.search || '') && s.phase === 'saka') for (const g of groups) if (g && g.defMultPlayer != null) g.defMultPlayer = (g.defMult || 1) * 2;
    D.cur = { s, at: s.at, waitAt: { x: s.at.x - 20, z: s.at.z }, waiting: s.phase === 'narrow', goal: { ...s.at }, enemyAt: { x: 0, z: 0 }, turnAt: { x: 0, z: 0 }, enemyCount: 0, enemyDistance: Infinity, groups, columns: F.oda.concat(groups), botRadius: Infinity, support: 0, settled: 0, outT: 0, t0: rt.t, sampledAt: rt.t, nudgeAt: rt.t };
    F.pressureStage = D.i; F.pressureSince = rt.t; F.pressureSayAt = Infinity;
    rt.setPhase(s.phase);
    const task = rt.obj('main', s.text, 'main');
    // 合流の進み太鼓を、接敵後の押し合いや射撃待ちの札へ持ち越さない。
    task.cue = ''; task.cueT = 0;
    if (s.phase === 'approach') {
      tanoSignal(rt, 'susume', F.taki, '合図：太鼓の早打ちと法螺貝。進め');
      rt.say('滝川の組頭', '進み太鼓じゃ。法螺に従い、谷道の先手へ続け', 3.5);
      // 12/05 13:50 UTC クラウド（田野の持ち主・⑥写真 1332_1）：馬の本人が六秒で先手（−93歩）を追い越し、印（−62歩）まで人の居ない谷道を一人で駆けた。
      //   進み太鼓で先手を駆け足に。本人が印に着く頃に先手の頭が印の八歩手前に並び、合流の絵になる（追い付いたら flowTick が早足へ戻す）
      tanoDashFar(F.front, s.at.x, 12);
      // 11/18 クラウド（田野の持ち主・journey 0:20「両側の山の上に地下人の鉄砲の煙」）：勝頼を天目山へ入れなかった土地の者が、
      // 谷の奥の斜面から武田へ撃ちかける。兵の絵は置かず、遠い一発の音と斜面の白い煙だけ（字は出さない）。
      for (const [t, x, z] of [[7, -14, -44], [15, 18, 46], [24, 46, -40], [31, 78, -46]]) rt.after(t, () => {
        if (rt.over || F.ending || tanoMission(rt) > 1) return;   // 谷道と四郎作の下手のうちだけ
        const W = rt.world, y = W.heightAt(x, z);
        W.gunSmoke(x, z, 0xc9c7bd, true);
        rt.army.playFar('gun', { x, y: y + 1.5, z }, 0.45);
      });
    }
    if (s.phase === 'tano') {
      // 奥の侍六人を放つ。父子は最期まで守り、北条夫人は侍四十一人に数えない。
      for (const u of F.defenders[4].units) { u.noTarget = false; u.invuln = false; }
      for (const u of F.principals?.units || []) u.nameOpen = true;
      // 土屋昌恒の衆は死に物狂いで斬り込む（critic60 田野 14「十三人を無傷で斬った」）。最後の守りだけ刃を重く、構えて待たずに寄る
      { const g4 = F.defenders[4]; g4.dmgMult = Math.max(g4.dmgMult || 1, 1.6); g4.aggro = Math.max(g4.aggro || 0, 12); }
      rt.climax = true;
      // 11/18 クラウド（田野の持ち主 22:55・⑥390秒の写真）：屋敷の段の初め、本人が柵の口（百歩）に着いても先手の真ん中は五十歩・列頭も六十八歩で十二秒止まり、
      //   本人が庭の口に一人で立った（描かずの数え：本人の前の味方0が二十秒続く）。屋敷へは駆け込む（信長公記「取り籠め」）。先手と後ろの手の歩みを早足に。
      for (const g of [F.front, F.kawa]) if (g) g.speed = Math.max(g.speed || 2.2, 3.4);
      // 11/19 クラウド（田野の持ち主 00:50）：早足にしても段の初めの六秒は先手の真ん中が六十三歩から動かず、列頭も九十四歩で止まった
      //   （描かずの数え：本人の前の味方0が十二秒）。柵の段で伸びた列の尻を待って列頭が止まる（army_groups の列の伸びの待ち）。
      //   屋敷へ駆け込む間は列の伸びを二十八歩まで許し、尻は後から駆けて追う（木ノ芽峠の縦隊と同じ g.tailTol）。
      for (const g of [F.front, F.kawa]) if (g) g.tailTol = Math.max(g.tailTol || 0, 28);
      // 火の位置と大きさは場面の補完。父子を炎で隠さず、屋敷側だけに置く。
      rt.world.addFire(128, 2, { size: 2.4, h: 1, blackSmoke: true });
      rt.world.addFire(131, 3, { size: 1.8, h: 0.8, blackSmoke: true });
      rt.say('物見', '柵の口から入れ。屋敷の脇を進み、奥の敵を退けよ', 4);
      // 11/18 クラウド（田野の持ち主・journey ⑤「奥から読経の声」）：父子の居所の奥から読経と木魚が、最期まで間を置いて聞こえる。字は足さない。
      { const at = { x: 141, y: rt.world.heightAt(141, -8) + 1.2, z: -8 };
        const chant = () => { if (rt.over || F.principalsDead) return; rt.army.playFar('dokyo', at, 0.7); rt.after(7, chant); };
        rt.after(3, chant); }
    }
    if (s.phase === 'narrow') rt.say('鉄砲頭', '射手の前を空けよ。鉄砲が鳴ったら槍で押せい', 3.5);
    if (s.phase === 'oi') {
      for (const g of groups) { for (const u of g.units) { u.noTarget = false; u.invuln = false; } g.noAI = false; }
      sfx('horagai', 0.5);
      if (s.guards?.[0] === 8) {
        rt.say('物見', '谷道の奥から武田の物見が下りて来たぞ！　勝頼の居所を探らせるな', 3.4);
        rt.after(4, () => { if (!F.ending && !rt.over) rt.say('武田の侍', '織田の先手じゃ。御屋形様へ知らせる前に、ここで食い止めよ！', 3); });
      } else if (s.guards?.[0] === 6) {
        rt.say('使番', '勝頼の一行は天目山へ落ちるぞ！　殿の小勢が谷道を塞いでおる', 3.4);
        rt.after(5, () => { if (!F.ending && !rt.over) rt.say('滝川の組頭', '殿を崩せ。天目山へ上げるな、田野で追い詰めるのじゃ', 3.2); });
      } else {
        rt.say('物見', '奥から殿の二の手が引き返して来たぞ！', 3);
        rt.after(4, () => { if (!F.ending && !rt.over) rt.say('武田の侍', '御屋形様の背は我らが守る。ここで死ぬぞ！', 3); });
      }
    }
    if (s.phase === 'saka' && F.abe) {
      for (const u of F.abe.units) { u.noTarget = false; u.invuln = false; }
      F.abe.noAI = false;
      // 11/19 クラウド（田野の持ち主 02:35）：02:07 の残り「崖道の段が鉄砲の押しの前に済むと、先手は崖道の手前に残ったまま坂の段へ移る」。
      //   先手の真ん中が印から四十歩より後ろの間は、安倍の衆を坂の上の持ち場で槍を構えて待たせる（柵の段の sortieHold と同じ形）。
      //   先手が印の三十歩手前に来るか、本人が安倍の衆の十二歩内に入るか、十秒たったら打ちかかる。
      if (F.front && fighting(F.front)) {
        const fc = F.front.center(F.front._centerProbe);
        if (fc && fc.x < s.at.x - 40) { F.abe.noAI = true; D.cur.abeHold = true; D.cur.abeHoldAt = rt.t; }
      }
      // 11/19 クラウド（田野の持ち主 00:45）：描かずの数えで坂の段（435〜450秒）は先手の真ん中が本人より二十〜三十歩後ろで、本人の前の味方0が十秒余り。
      //   坂を押し上げる先手と後ろの手は早足に、伸びた列の尻を待って列頭を止めない（屋敷の段と同じ g.tailTol）。
      for (const g of [F.front, F.kawa]) if (g) { g.speed = Math.max(g.speed || 2.2, 3.4); g.tailTol = Math.max(g.tailTol || 0, 28); }
      // 11/19 クラウド（田野の持ち主 02:10）：崖道の段が鉄砲の押しの前に済むと、先手は崖道の手前（印の二十歩手前）に残ったまま坂の段へ移り、
      //   坂から柵の段の初めに先手の真ん中が本人より五十〜七十歩後ろだった（描かずの数え四回に一回）。印から四十歩より後ろの先手は駆け足で坂を上る。
      if (F.front && F.front.anchor.x < s.at.x - 40) F.front.speed = Math.max(F.front.speed, 4.4);
      // 11/19 クラウド（田野の持ち主 03:00）：描かずの数え三回で坂の段の初めの後ろの手の真ん中が本人より三十〜八十歩後ろ。印から五十歩より後ろなら駆け足（追い付いたら早足へ戻す・flowTick）。
      tanoDashFar(F.kawa, s.at.x, 50);
      sfx('toki', 0.6);
      rt.say('安倍宗貞', '御屋形様の御前へは一歩も通さぬ。安倍加賀、ここにあり！', 3.2);
      rt.after(4, () => { if (!F.ending && !rt.over) rt.say('滝川の組頭', '坂の上に新手じゃ！　槍をそろえ直して押し上げよ', 3); });
    }
    // 交戦中は到着点へ振り返らせない。敵を退けたら組をそろえる印を戻す。
    const current = D.cur;
    // 射撃待ちの印は槍の待機位置。射手より前の寄せ口へ案内しない。
    // 11/4 jin：印は missionPin の▼一つだけ（敵を追う赤い印・曲がり角の印・持ち場の名札は出さない）。
    rt.zone('dp', s.at.x, s.at.z, s.kind === 'move' ? 8 : 12);
    sendColumn(rt, s.at, s.phase);
    for (const g of groups) {
      if (!fighting(g)) continue;
      // 今の持ち場だけが打って出る。次の守兵は本人を追わず、その場で迎える。
      g.guardOn = false;
      if (s.phase === 'tano') {
        // 屋敷の段になった守兵は、父子の前で寄せ手に打ちかかる。
        // 刃と索敵の強さだけを上げても、待機の下知のままでは寄れない。
        // 11/17 クラウド（journey ④・物差しの4〜7分）：初めの二十五秒は屋敷の口で並んで矢を射る。矢が尽きる（時が来る・二人討たれる）と斬り込む。
        g.noAI = true; g.frontlineMobilize = false; g.order = 'hold'; g.path = null; g.fire = true;
        g.formation = 'line'; g.facing = -Math.PI / 2; g.onArrive = null;
        D.cur.tsuchiyaOutAt = rt.t + 25;
        continue;
      }
      g.frontlineMobilize = true;
      if (s.phase === 'oi') {
        // 谷道の殿は持ち場から寄せ手へ打ちかかる
        g.noAI = false; g.order = 'attack'; g.path = null; g.onArrive = null; g.aggro = 12; g.seekRange = 30;
        continue;
      }
      if (s.phase === 'fence') {
        // 柵の内で待つだけにせず、既存の十人が西の口から打って出る。
        g.aggro = 12;
        // 11/18 クラウド（田野の持ち主 20:40）：先手の列は坂から三十六歩を歩くので、すぐ打って出ると本人だけが柵の前で十人を受け、先手の真ん中は十〜二十歩後ろだった。
        //   先手の列頭が柵の口の三十二歩手前に来るまで（長くて十二秒・本人が柵の四歩手前まで来たらすぐ）柵の内で待つ。
        D.cur.sortieHold = true; D.cur.sortieHoldAt = rt.t;
        // 11/19 クラウド（田野の持ち主 00:55）：描かずの数えで柵の段の初めの八秒、本人が坂から柵へ駆け、先手の真ん中は二十五〜三十五歩後ろ・後ろの手は七十歩後ろ（本人の前の味方0）。
        //   柵の口へ寄せる先手と後ろの手は段の初めから早足に、伸びた列の尻を待って列頭を止めない。
        for (const fg of [F.front, F.kawa]) if (fg) { fg.speed = Math.max(fg.speed || 2.2, 3.4); fg.tailTol = Math.max(fg.tailTol || 0, 28); }
        D.cur.sortieAt = rt.t + 4;
        // 11/19 クラウド（田野の持ち主 03:00）：柵の段の初めも先手の真ん中が本人より二十〜三十歩・後ろの手が五十〜九十歩後ろ（描かずの数え三回）。遠い組は駆け足で柵へ。
        tanoDashFar(F.front, s.at.x, 40); tanoDashFar(F.kawa, s.at.x, 50);
        continue;
      }
      // 谷道の殿と控えだけが先手を迎える。柵の十人は屋敷の持ち場に残す。
      // 11/1 実機：群れの全部が段の初めから本人だけを狙い、先手が着く前に本人が二太刀で倒れた（iPad の田野・43秒）。
      //   田野は追う織田が大勢で、武田は最後の抵抗。守兵は持ち場で並んで待ち（槍衾は前の列へ詰め寄るので line）、
      //   織田の先手が寄ってから本人を名指しせずに打ちかかる（flowTick の valleyCharge）。落ちのびる小勢の一撃も軽くする。
      if (s.phase === 'valley') {
        if (g === F.defenders[0]) { const c = g.center(g._centerProbe); g.anchor = { x: c.x, z: c.z }; }
        g.noAI = true; g.path = null; g.formation = 'line'; g.facing = -Math.PI / 2; g.order = 'hold'; g.focus = null; g.onArrive = null;
        g.dmgMult = Math.min(g.dmgMult ?? 1, 0.6); g.frontlineMobilize = false; g.seekRange = Math.min(g.seekRange ?? 8, 8);
        // 11/18 クラウド（田野の持ち主・05:40）：act bot 六回のうち三回が「侍から受けた傷0」（簡単すぎる）。名指しはしないまま、
        //   本人に当たった一太刀だけは死に物狂いの重さ（0.6→0.9）に戻す。先手との押し合い（dmgMult 0.6）はそのまま。
        g.dmgMultPlayer = 0.9;
        continue;
      }
      // 守兵の後列も曲がり角を通す。寄せ口と到着後の槍衾は変えない。
      roadOrder(g, s.at.x + 6, s.at.z, 'yari');
    }
    // 持ち場へ着くまでは射手が槍の後ろから勝手に撃たない。
    F.tgun.holdFire = true; F.tgun.fire = true;
    if (s.phase !== 'narrow') F.tgun.onArrive = () => { F.tgun.order = 'hold'; F.tgun.path = null; F.tgun.formation = 'line'; F.tgun.facing = Math.PI / 2; F.tgun.onArrive = null; F.tgun.holdFire = false; };
  },
  flowTick(rt, dt) {
    const F = rt.flags, D = F.dp, C = D && D.cur;
    if (!D || !D.on || !C || rt.over || !rt.player.u.alive) return;
    // 道の後列待ちだけをほどく。時刻で敵全員の狙いを本人へ変えない。
    if (rt.t >= (F.pressureAt || 0)) pressureTick(rt, D.i, NO_FOES, C.columns, '');
    // 11/18 クラウド（田野の持ち主 20:30・⑥380秒の写真）：柵の口の十人を払った後、先手は十四歩後ろ・後ろの手は三十四歩後ろに残り、
    //   柵へ歩く本人の前に兵が二人しか映らなかった。打って出た衆が尽きたら、先手を柵の口の手前（百歩）へ、後ろの手を十二歩後ろへ繰り出す。
    // 11/19 クラウド（田野の持ち主 04:00）：描かずの数え四回のうち二回、崖道の段で前へ出て斬り合った先手の槍の三〜四人が、持ち場（印の二十歩手前）へ戻る時に
    //   崖と味方の詰まりを斜面の回り道（army_move の slopeWay）で避け、そのまま山腹を百歩上（z -67〜-107）まで登って段の終わりまで戻らなかった（組の真ん中も遅れる）。
    //   小山田信茂の組の旗持ちも、谷道の持ち場 (-97,5) から北の山腹 (-119,-24) へ登った（描かずの数え一回）。
    //   道から十六歩より外の山腹にいて、斬り合っておらず、本人から四十五歩より遠く画面の外の者だけ、一秒に一度、自分の持ち場へ戻す（本能寺の並べ直しと同じ手）。
    if (rt.t >= (F.strayAt || 0)) {
      F.strayAt = rt.t + 1;
      const pp = rt.player.u.pos, W = rt.world;
      for (const g of [F.front, F.kawa, F.tgun, F.oyamada]) if (g && !g.routed && g.units) for (const u of g.units) {
        if (!u.alive || u.gone || u.fleeing || u.target || u.atk || u.downed || u.climb || u.offscreen === false || u.isPlayer) continue;
        if (roadDistance(u.pos.x, u.pos.z) <= 16 || Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 45) continue;
        const h = g.slotPos(u.slot, g.initial, g._slotProbe || (g._slotProbe = { x: 0, y: 0, z: 0 }));
        if (!W.walkable(h.x, h.z) || Math.hypot(h.x - pp.x, h.z - pp.z) < 30) continue;
        u.pos.x = h.x; u.pos.z = h.z; u.pos.y = W.heightAt(h.x, h.z); u._cpx = undefined; u.warpedOnce = true;
        u.moveTo = null; u._slopeX = u._slopeZ = 0; u._slopeSide = 0; u.aiT = 0;
        if (u.mesh) u.mesh.position.copy(u.pos);
      }
    }
    // 11/19 クラウド（田野の持ち主 04:50）：04:12 の残り＝坂の段で後ろの手の「遅れを待つ」(_waitT) が四十〜四十八秒続き、列の真ん中が本人より四十〜五十歩後ろ。
    //   谷道の尻に残った数人を列頭が待ち続け、待つ間は列頭も止まる。坂と柵の段で、後ろの手と先手のうち、道の上で自分の持ち場より二十五歩以上後ろにいて、
    //   斬り合っておらず、本人から四十五歩より遠く画面の外の者は、二秒に一度、持ち場の八歩後ろへ寄せる（山腹の迷い出しと同じ手・持ち場が本人の三十歩内なら寄せない）。
    if ((C.s.phase === 'saka' || C.s.phase === 'fence') && rt.t >= (F.tailPullAt || 0)) {
      F.tailPullAt = rt.t + 2;
      const pp = rt.player.u.pos, W = rt.world;
      for (const g of [F.kawa, F.front]) if (g && !g.routed && g.units && g.order === 'path') for (const u of g.units) {
        if (!u.alive || u.gone || u.fleeing || u.target || u.atk || u.downed || u.climb || u.offscreen === false || u.isPlayer || u.woundOut || u.rearWound) continue;
        if (Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 45) continue;
        const h = g.slotPos(u.slot, g.initial, g._slotProbe || (g._slotProbe = { x: 0, y: 0, z: 0 }));
        if (h.x - u.pos.x < 25) continue;
        const tx = h.x - 8, tz = h.z;
        if (!W.walkable(tx, tz) || Math.hypot(tx - pp.x, tz - pp.z) < 30) continue;
        u.pos.x = tx; u.pos.z = tz; u.pos.y = W.heightAt(tx, tz); u._cpx = undefined; u.warpedOnce = true;
        u.moveTo = null; u._slopeX = u._slopeZ = 0; u._slopeSide = 0; u.aiT = 0;
        if (u.mesh) u.mesh.position.copy(u.pos);
      }
    }
    // 駆け足にした組は、真ん中が本人の十五歩後ろまで追い付いたら早足（3.4）へ戻す（坂と柵の段の初めの tanoDashFar）。
    for (const g of [F.front, F.kawa]) if (g && g._dash && fighting(g) && C.s.phase !== 'approach') {
      const c = g.center(g._centerProbe);
      if (c && c.x >= rt.player.u.pos.x - 15) { g.speed = 3.4; g._dash = false; }
    }
    if (C.s.phase === 'saka' && C.abeHold) {
      const fc = fighting(F.front) ? F.front.center(F.front._centerProbe) : null;
      const ac = fighting(F.abe) ? F.abe.center(F.abe._centerProbe) : null;
      const pp = rt.player.u.pos;
      if (!ac || !fc || fc.x >= C.s.at.x - 30 || Math.hypot(pp.x - ac.x, pp.z - ac.z) < 12 || rt.t - C.abeHoldAt >= 10) {
        C.abeHold = false;
        if (F.abe) F.abe.noAI = false;
      }
    }
    if (C.s.phase === 'fence' && C.sortieHold) {
      let lead = -Infinity;
      for (const u of F.front.units) if (u.alive && !u.fleeing) lead = Math.max(lead, u.pos.x);
      if (lead >= C.s.at.x - 32 || rt.player.u.pos.x >= C.s.at.x - 4 || rt.t - C.sortieHoldAt >= 12) {
        C.sortieHold = false;
        if (fighting(F.defenders[3])) roadOrder(F.defenders[3], C.s.at.x - 10, C.s.at.z, 'yari', true);
      }
    }
    // 11/18 クラウド（田野の持ち主 21:55・⑥390秒の写真）：打って出た衆と本人が柵の手前（七十歩）で斬り合う間、先手は八十四歩の持ち場で止まり
    //   真ん中が本人より二十歩後ろ、後ろの手は五十歩に残って、写真では本人が骸の中に一人だった。斬り合いが続く間は六秒ごとに、
    //   本人より十二歩以上後ろの先手を本人の四歩先へ、二十四歩以上後ろの後ろの手を本人の十二歩後ろへ寄せる（着いたら打ちかかる）。
    if (C.s.phase === 'fence' && !C.sortieHold && !C.frontToGate && rt.t >= (C.pushAt || 0) && fighting(F.defenders[3])) {
      C.pushAt = rt.t + 6;
      const px = rt.player.u.pos.x;
      const cx = (g) => { let s = 0, n = 0; for (const u of g.units) if (u.alive && !u.fleeing) { s += u.pos.x; n++; } return n ? s / n : Infinity; };
      if (px >= 56 && px < C.s.at.x + 4) {
        if (cx(F.front) < px - 12) roadOrder(F.front, Math.min(px + 4, C.s.at.x + 2), C.s.at.z, 'yari', true);
        // 11/19 クラウド（田野の持ち主 01:55）：持ち場が本人の十二歩後ろより先にある時は、後ろの手を引き返させない（要が五十三歩から二十六歩へ戻った）。
        if (cx(F.kawa) < px - 24 && F.kawa.anchor.x < px - 12) roadOrder(F.kawa, px - 12, C.s.at.z, 'yari');
      }
    }
    if (C.s.phase === 'fence' && !C.frontToGate && !fighting(F.defenders[3])) {
      C.frontToGate = true;
      // 11/18 クラウド（田野の持ち主 23:10）：柵の十人を払った後も先手は六十三歩で止まり、屋敷の段の初めの十五秒は本人の前に味方0だった。柵の口へも早足で詰める。
      for (const g of [F.front, F.kawa]) if (g) { g.speed = Math.max(g.speed || 2.2, 3.4); g.tailTol = Math.max(g.tailTol || 0, 28); }
      roadOrder(F.front, C.s.at.x + 2, C.s.at.z, 'yari');
      roadOrder(F.kawa, C.s.at.x - 12, C.s.at.z, 'yari');
    }
    if (C.s.phase === 'narrow' && !F.volleyQueued && !F.narrowPush && F.tgun.order === 'hold' && F.tgun.count) {
      F.volleyQueued = true;
      C.gunWaitAt = rt.t;
      volleyAt(rt, { guns: () => F.dp.cur.s.phase === 'narrow' && !F.narrowPush && fighting(F.defenders[2]) ? [F.tgun] : [], foes: () => [F.defenders[2]], near: 45, max: 30, drop: 0, who: '鉄砲頭',
        line: '鉄砲が鳴ったぞ。槍をそろえて押せ',
        onFire: () => {
          F.volley = true;
          if (F.dp.cur === C) {
            rt.obj('main', C.s.text, 'main');
            tanoSignal(rt, 'kakari', F.front, '合図：陣太鼓の連打。槍で押せ');
            rt.say('滝川の組頭', '鉄砲が鳴ったぞ。陣太鼓に合わせ、槍の組、押せい', 3.5);
          }
          if (F.dp.cur.s.phase === 'narrow' && fighting(F.front)) roadOrder(F.front, F.dp.cur.at.x + 6, F.dp.cur.at.z, 'yari');
          battleEvent(rt, EVENT_VOLLEY, F.tgun.anchor, F.tgun, 0, true, '崖道に鉄砲の音が返る');
        } });
    }
    F.flowScan = (F.flowScan || 0) - dt;
    // 空いた持ち場へ歩く間も、索敵と道順調べは〇・四秒ごとに留める。
    // 討ち取り時は onKill が待ちを解くので、最後の一人を討った更新は遅らせない。
    if (F.flowScan > 0) return;
    F.flowScan = 0.4;
    // 射手の損耗や味方の割り込みで撃てなくても、槍の寄せへ切り替える。
    // 撃っていない鉄砲の音・煙・手柄は作らない。
    if (C.s.phase === 'narrow' && !F.volley && !F.narrowPush &&
        (!fighting(F.tgun) || (C.gunWaitAt !== undefined ? rt.t - C.gunWaitAt >= (K1211TANO ? 8 : 32) : rt.t - C.t0 >= (K1211TANO ? 15 : 45)))) {
      F.narrowPush = true; F.tgun.holdFire = true; F.tgun.fire = false;
      let armed = false, loaded = false;
      for (const u of F.tgun.units) {
        if (!u.alive || u.fleeing || u.woundOut || u.noTarget || u.type !== 'gun' || u.gunAmmo === 0) continue;
        armed = true;
        if (u.cd <= 0 && !u.reload && !(u.stagger > 0)) loaded = true;
      }
      rt.say('鉄砲頭', !fighting(F.tgun) ? '射手が倒れ、撃てる者がおらぬ' : !armed ? '撃てる玉が尽きた'
        : F.tgun.order !== 'hold' ? '射手が崖道へ着けぬ'
          : !loaded ? '玉込めが間に合わぬ'
            : '敵へ筒先が通らぬ', 3.5);
      rt.obj('main', C.s.text, 'main');
      // 押せの札・太鼓・槍の前進を同時に切り替え、本人だけを先へ出さない。
      roadOrder(F.front, C.at.x + 6, C.at.z, 'yari');
      tanoSignal(rt, 'kakari', F.front, '合図：陣太鼓の連打。鉄砲を待たず押せ');
      rt.say('滝川の組頭', '鉄砲は待たぬ。槍の組と崖道を押せ', 3.5);
    }
    const elapsed = Math.max(0, rt.t - C.sampledAt); C.sampledAt = rt.t;
    const p = rt.player.u.pos;
    // 四郎作の下手で先手が二十歩内へ寄った時だけ迎え撃つ。時刻だけで谷の入口へ出ない。
    //   前は段の初めから本人だけを目がけて押し寄せ、先手が着く前に本人が二太刀で倒れていた（iPad の田野・43秒）。
    if (C.s.phase === 'valley' && !C.charged) {
      let near = false;
      for (const og of F.oda) {
        if (near || !fighting(og)) continue;
        const c = og.center(og._centerProbe);
        for (const g of C.groups) for (const v of g.units) if (v.alive && Math.hypot(v.pos.x - c.x, v.pos.z - c.z) < 20) { near = true; break; }
      }
      if (near) {
        C.charged = true;
        for (const g of C.groups) if (fighting(g)) {
          // 11/3 bot：打ちかかる号令の後も、持ち場（anchor）に付く者が谷道で二十秒立ったままだった。持ち場を先手の前へ移す。
          const fc = fighting(F.front) ? F.front.center(F.front._centerProbe) : null;
          if (fc) { g.anchor = { x: Math.max(4, fc.x + 4), z: fc.z }; }
          // 先手が寄るまでは待機し、迎撃の下知で通常の索敵も戻す。
          g.noAI = false; g.guardOn = false;
          g.path = null; g.onArrive = null; g.order = 'attack'; g.focus = null; g.frontlineMobilize = true; g.formation = 'yari';
          g.seekRange = 18; g.aggro = 18;
        }
      }
    }
    // 柵の段だけ四秒ごとに寄せ直す。行軍中は道順を最初へ戻さない。
    if (C.s.phase === 'fence' && !C.sortieHold && rt.t >= C.sortieAt) {
      C.sortieAt = rt.t + 4;
      const g = F.defenders[3];
      if (fighting(g) && p.x >= 60 && p.x < 104 && distToPolyline(p.x, p.z, ROAD) < 8) {
        let nearest = Infinity, attacking = false;
        for (const u of g.units) if (u.alive && !u.fleeing && !u.woundOut && !u.noTarget) {
          nearest = Math.min(nearest, Math.hypot(u.pos.x - p.x, u.pos.z - p.z));
          if (u.atk || u.swing && !u.swing.done) attacking = true;
        }
        // 列の末尾が柵に残ると、到着待ちのまま打って出られない。
        // 通常の後列待ち十五秒より長く、実際の兵も動かず交戦も無い時だけ列を解く。
        // 一人ずつの歩き方は引き続き西の柵口を通す。
        // 隊の平均だけでは、前後の兵の動きが打ち消し合ったり、討死で平均が飛ぶ。
        // 崖道と同じく兵ごとの足取りを控え、全員が止まった時だけ待ちを解く。
        const watch = C.sortieWatch || (C.sortieWatch = {
          at: rt.t, positions: g.units.map((u) => ({ x: u.pos.x, z: u.pos.z })),
        });
        let moving = false;
        for (let i = 0; i < g.units.length; i++) {
          // 12/25 10:45 UTC クラウド 田野の持ち主（重さの帳の描かずの通し 198秒 例外 flowTick『reading x』）：見張りを作った後に組へ兵が足されると、
          //   その兵の前の位置が無く落ちた → 足された兵は今の位置から見張る（下の崖道の見張りも同じ）
          const u = g.units[i], prev = watch.positions[i] || (watch.positions[i] = { x: u.pos.x, z: u.pos.z });
          if (tanoFighter(u) && Math.hypot(u.pos.x - prev.x, u.pos.z - prev.z) >= 1) moving = true;
        }
        if (g.order !== 'path' || attacking || moving) {
          watch.at = rt.t;
          for (let i = 0; i < g.units.length; i++) {
            const q = watch.positions[i] || (watch.positions[i] = { x: 0, z: 0 });
            q.x = g.units[i].pos.x; q.z = g.units[i].pos.z;
          }
        } else if (rt.t - watch.at >= 24) {
          g.path = null; g.onArrive = null; g.order = 'attack'; g.formation = 'yari';
          g.noAI = false; g.guardOn = false; g.frontlineMobilize = true; g.seekRange = 18;
        }
        // 既に打ち合っている時は、下知で槍の動きを止めない。
        // 寄せ直した時も、到着後は待機に戻さず打って出た侍の攻撃を続ける。
        if (nearest > 12 && g.order !== 'path' && g.order !== 'attack') roadOrder(g, Math.max(62, Math.min(98, p.x + 6)), 0, 'yari', true);
      }
    }
    // 敵将は姿が近づいてから名と声を結ぶ。味方の将は下知が届く距離で話す。
    const speaker = C.s.phase === 'narrow' ? F.defenders[2].units[0] : C.s.phase === 'fence' ? F.kawa.leader : null;
    if (!C.generalSaid && speaker?.alive && Math.hypot(p.x - speaker.pos.x, p.z - speaker.pos.z) <= (speaker.team === 0 ? 12 : 24)) {
      C.generalSaid = true;
      rt.say(speaker.name, C.s.phase === 'narrow' ? '屋敷へ通すな。狭い道で迎えよ' : '敵が柵から打って出るぞ。先手の後ろを支えよ', 3);
    }
    const advantage = tanoAdvantage(rt);
    if (!advantage && rt.canFailMission() && !fighting(F.front) && !fighting(F.kawa)) {
      D.on = false; F.ending = true; rt.setPhase('end'); rt.unmark('dp'); rt.unzone('dp'); rt.unmark('turn'); rt.objProgress('main', ''); rt.objFail('main'); rt.tracker.main = false;
      rt.banner('先手が崩れた', '戦える味方が足りぬ。退け'); rt.player.u.invuln = true; rt.finish({ scriptedEnd: true, failureReason: '先手と後詰が崩れた' }, 8); return;
    }
    if (!C.nudged && rt.t - C.nudgeAt >= 30 && !inYard(p.x, p.z) && roadDistance(p.x, p.z) > 8) {
      C.nudged = true; rt.bark('川へ下りるな。谷道の旗へ戻れ');
    }
    if (C.s.phase === 'tano' && C.tsuchiyaOutAt && (rt.t >= C.tsuchiyaOutAt || F.defenders[4].count <= F.defenders[4].initial - 2)) {
      C.tsuchiyaOutAt = 0;
      const g = F.defenders[4];
      if (fighting(g)) {
        g.noAI = false; g.frontlineMobilize = true; g.order = 'attack'; g.path = null; g.seekRange = 18;
        g.formation = 'yari'; g.facing = -Math.PI / 2;
        rt.say('土屋昌恒', '矢は尽きた。御屋形様の御前、一歩も通さぬ', 3.5);
      }
    }
    const inside = C.s.phase !== 'tano' || (p.x > 104 && p.x < 144 && p.z > -14 && p.z < 16);
    const distance = Math.hypot(p.x - C.at.x, p.z - C.at.z);
    // 屋敷の守兵は残し、谷道に取り残された別の組だけ続きの段と同じ基準で除く。
    const clear = C.s.phase === 'tano' ? !F.defenders.some(tanoFightingAhead(rt)) : !C.groups.some(fighting);
    // 敵を押して先へ出た者を、空になった崖道や柵の外へ引き返させない。
    // 谷道・崖道の敵を退けて柵内まで進んだ場合も、空いた持ち場へ戻さない。
    // 屋敷の段では従来どおり奥へ進む必要がある。
    const passed = clear && ((C.s.phase === 'valley' || C.s.phase === 'narrow' || C.s.phase === 'saka' || C.s.phase === 'oi') &&
      (p.x >= C.at.x && p.x < 104 && distToPolyline(p.x, p.z, ROAD) < 8 || inYard(p.x, p.z)) ||
      C.s.phase === 'fence' && inYard(p.x, p.z));
    const near = inside && (distance < (C.s.kind === 'move' ? 8 : 12) || passed);
    // 劣勢でも、持ち場へ戻れる間は時刻だけで任務を失敗にしない。
    // 敗北は上の先手・後詰の壊滅と、本人の討死で判定する。
    C.enemyCount = 0; C.enemyDistance = Infinity;
    for (const g of C.s.phase === 'tano' ? F.defenders : C.groups) {
      for (const u of g.units) {
        if (!tanoFighter(u) || g.routed || C.s.phase === 'tano' && p.x >= 100 && u.pos.x <= p.x - 30) continue;
        C.enemyCount++;
        const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
        if (d < C.enemyDistance) { C.enemyDistance = d; C.enemyUnit = u; }
      }
    }
    // 11/19 クラウド（田野の持ち主 08:00・⑥230秒の写真）：崖道の守兵の最後の一人が本人の二十歩より後ろに取り残され、本人は坂で安倍の衆と斬り合うのに
    //   右上は「小宮山友晴の衆 13/14」・ピンは後ろのまま百秒近く段が進まなかった。残り一人が本人より二十歩後ろに十二秒いたら、その組は天目山の方へ落ちる（途中から続ける時と同じ落とし方）。
    if (C.enemyCount === 1 && C.s.phase !== 'tano' && C.s.phase !== 'fence' && C.enemyUnit && C.enemyUnit.pos.x < p.x - 20) {
      if (!C.loneAt) C.loneAt = rt.t;
      else if (rt.t - C.loneAt > 12) {
        for (const g of C.groups) if (g?.units && !g.routed && g.units.includes(C.enemyUnit)) { g.noRout = false; g.routed = true; g.order = 'flee'; g.fleeSet = true; g.fleeDir = { x: 1, z: 0 }; g.morale = 0; for (const u of g.units) if (u.alive && !u.invuln) u.fleeing = true; }
        C.loneAt = 0;
      }
    } else C.loneAt = 0;
    // 自動操作と画面のピンで同じ最寄りの残敵を追う。
    C.guideEnemy = tanoNearestFoe(rt);
    if (C.guideEnemy) C.enemyDistance = Math.hypot(C.guideEnemy.pos.x - p.x, C.guideEnemy.pos.z - p.z);
    if (C.guideEnemy) { C.enemyAt.x = C.guideEnemy.pos.x; C.enemyAt.z = C.guideEnemy.pos.z; }
    // 11/28 16:50 クラウド 田野の持ち主（K582・act bot 1630-2 の311秒★★）：屋敷の段で本人が平屋敷の▼（十二歩内）に着いても、
    //   残る守兵が二十歩より遠くで構えたまま六秒なにも起きなかった。着いて四秒、二十歩内に敵が居なければ、一番近い残りの組が本人へ斬り込む（声も一度）。
    if (C.s.phase === 'tano' && inside && distance < 12 && C.guideEnemy && C.enemyDistance > 20) {
      if (!C.callAt) C.callAt = rt.t;
      else if (rt.t - C.callAt > 4) {
        C.callAt = 0;
        const g = F.defenders.find((d) => d.units.includes(C.guideEnemy));
        if (g && fighting(g) && !(g.order === 'attack' && !g.noAI)) {
          g.noAI = false; g.frontlineMobilize = true; g.order = 'attack'; g.path = null; g.seekRange = Math.max(g.seekRange || 0, 40); g.formation = 'yari';
          if (!C.callSaid) { C.callSaid = true; rt.say('滝川の組頭', '奥の衆が打って出たぞ。構えよ', 3); }
        }
      }
    } else C.callAt = 0;
    // 隊の平均は空いた道や次の持ち場に出る。今の任務に残る最寄りの兵を示す。
    if (C.enemyCount) { C.goal.x = C.enemyAt.x; C.goal.z = C.enemyAt.z; }
    else { C.goal.x = passed ? p.x : C.at.x; C.goal.z = passed ? p.z : C.at.z; }
    const ready = C.s.phase !== 'narrow' || F.volley || F.narrowPush || !fighting(F.tgun) || !fighting(F.defenders[2]);
    // 射撃後は崖道の守兵も待機を解く。行軍中は道順を保ち、到着してから打ちかかる。
    // noAI のまま持ち場を守らせると、押し合いで離れた最後の侍へ双方が寄らなかった。
    if (C.s.phase === 'narrow' && ready) {
      for (const g of C.groups) {
        if (!fighting(g)) continue;
        // 後列が切岸で止まると、到着の下知が返らず行軍のまま残る。
        // 射撃後、兵が二十四秒歩かず、打ち合えない者が残る時だけ到着待ちを解く。
        // 前列の攻撃だけでは後列の足取りを数え直さない。歩く間は道順を保つ。
        if (g.order === 'path') {
          const watch = C.marchWatch || (C.marchWatch = {
            at: rt.t, positions: g.units.map((u) => ({ x: u.pos.x, z: u.pos.z })),
          });
          let moving = false, waiting = false;
          for (let i = 0; i < g.units.length; i++) {
            const u = g.units[i], prev = watch.positions[i] || (watch.positions[i] = { x: u.pos.x, z: u.pos.z });
            if (!tanoFighter(u)) continue;
            if (!(u.atk || u.swing && !u.swing.done)) waiting = true;
            if (Math.hypot(u.pos.x - prev.x, u.pos.z - prev.z) >= 1) moving = true;
          }
          if (moving) {
            watch.at = rt.t;
            for (let i = 0; i < g.units.length; i++) {
              const u = g.units[i], prev = watch.positions[i] || (watch.positions[i] = { x: u.pos.x, z: u.pos.z });
              prev.x = u.pos.x; prev.z = u.pos.z;
            }
          }
          if (!waiting || rt.t - watch.at < 24) continue;
          g.path = null; g.onArrive = null;
        } else {
          C.marchWatch = null;
          if (g.order !== 'hold') continue;
        }
        g.noAI = false; g.guardOn = false; g.frontlineMobilize = true;
        g.order = 'attack'; g.seekRange = 18; g.aggro = 18;
      }
    }
    // どの持ち場でも、固定の寄せ口から離れた守兵へ先手が道を歩いて寄せる。
    // 本人が離れていても進めるが、次の持ち場の敵は追わない。
    // 四秒に一度だけ調べ、行軍中と打ち合い中は下知を上書きしない。
    if (C.s.kind !== 'move' && ready && !clear && rt.t >= (C.spearAt || 0)) {
      C.spearAt = rt.t + 4;
      for (const g of F.oda) {
        if (g !== F.front && g !== F.kawa) continue;
        // 先手が健在でも、崖道の寄せが二十秒続いたら後詰が列の穴を支える。
        // 射撃待ちには入らず、指揮所と射手の持ち場は保つ。
        if (g === F.kawa && fighting(F.front) && F.front.count >= F.front.initial / 2 && rt.t - C.t0 < 20) continue;
        if (!fighting(g) || g.order !== 'hold') continue;
        let touching = false, target = null, distance = Infinity;
        for (const u of g.units) {
          if (!u.alive || u.fleeing || u.woundOut || u.noTarget) continue;
          if (u.atk || u.swing && !u.swing.done) { touching = true; break; }
          for (const eg of C.s.phase === 'tano' ? F.defenders : C.groups) for (const e of eg.units) {
            if (eg.routed || !tanoFighter(e)) continue;
            const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
            // 八歩では槍が届かない。実際の間合いへ入るまで寄せ直す。
            if (d <= Math.max(u.reach || 0, e.reach || 0) + 0.3 &&
                Math.abs(e.pos.y - u.pos.y) < 1.5 && localClear(rt.army, u.pos, e.pos)) touching = true;
            if (d < distance) { distance = d; target = e; }
          }
        }
        // 11/18 クラウド（田野の持ち主・09:12）：本人を追って谷道を下った守兵へ、四十人の後詰の列まで向きを返させると、
        //   狭い谷道で列が一所に重なって止まった（act bot 70秒 oi・(-105,-1)・path のまま）。後詰は後ろへは返さず、先手が寄せる。
        if (g === F.kawa && target && target.pos.x < g.anchor.x - 4) continue;
        if (!touching && target) {
          // 守兵が本人を追って崖道の外へ出ても、今の九人を見失わない。
          // 次の持ち場の守兵は上の候補に含めず、既存の谷道・西の口を歩かせる。
          if (inYard(target.pos.x, target.pos.z))
            roadOrder(g, Math.max(108, target.pos.x - 2), target.pos.z, 'yari');
          else if (distToPolyline(target.pos.x, target.pos.z, ROAD) < 8 &&
              target.pos.x >= ROAD[0][0] && target.pos.x < 104)
            roadOrder(g, Math.min(100, target.pos.x - 2), target.pos.z, 'yari');
        }
      }
    }
    // 12/12 クラウド 田野の持ち主（act bot 1638 316秒 tano ★★）：後ろの手42人が attack のまま、庭の真ん中の家（128,0・西の壁 x≈124.5）の
    //   西の壁の前 (120,2) に二十秒重なって止まった（遠くの軽い兵28人・行き先は家の東の守兵）。家の西の前で八秒動かない時は、
    //   後ろの手は庭の西の口を押さえる持ち場へ戻し（journey ⑤）、先手は北脇の道（西の口→116,-8）から家の向こうへ寄せ直す
    if (C.s.phase === 'tano' && rt.t >= (C.houseJamAt || 0)) {
      C.houseJamAt = rt.t + 2;
      for (const g of [F.front, F.kawa]) {
        if (!fighting(g) || g.order !== 'attack' && g.order !== 'path') { if (g) g._tnJam = null; continue; }
        const c = g.center(g._centerProbe);
        if (!c || !(c.x > 112 && c.x < 125.5 && c.z > -5.5 && c.z < 6.5)) { g._tnJam = null; continue; }
        const j = g._tnJam;
        if (!j || Math.hypot(c.x - j.x, c.z - j.z) > 1.5) { g._tnJam = { x: c.x, z: c.z, t: rt.t }; continue; }
        if (rt.t - j.t < 8) continue;
        g._tnJam = null;
        if (g === F.kawa) roadOrder(g, 110, 0, 'yari');
        else roadOrder(g, 126, -10, 'yari', true);
        for (const u of g.units) if (u.alive) { u.target = null; u.aiT = Math.min(u.aiT ?? 0, 0.3); }
      }
    }
    C.engaged = inside && C.enemyDistance < 25 && !clear;
    C.seeking = !clear && (ready || C.enemyDistance <= 12);
    C.waiting = !ready && !C.seeking;
    // 残敵を追う時も柵の口・谷道の曲がりを通す。柵越しの敵へ直進させない。
    // 行き先の印と同時に敵の印を出さず、通り口を抜けたら敵へ戻す。
    const destination = C.seeking ? C.enemyAt : C.waiting ? C.waitAt : C.at;
    const route = valleyWay(rt.army, rt.player.u, destination);
    C.routeTurn = route !== destination && Math.hypot(route.x - p.x, route.z - p.z) > 0.6;
    C.yardTurn = inYard(p.x, p.z) !== inYard(destination.x, destination.z);
    C.houseTurn = C.routeTurn && inYard(p.x, p.z) && inYard(route.x, route.z);
    if (!passed && C.routeTurn) {
      // 移動用の座標は退避・接敵でも書き換わる。表示には段ごとの座標を使う。
      C.turnAt.x = route.x; C.turnAt.z = route.z;
    }
    // 敵が残る間に先手の近くで支えた事を数える。到着後の待ちだけでは手柄にしない。
    if (!clear && inside && distance < 25 && Math.hypot(p.x - C.goal.x, p.z - C.goal.z) < 25) C.support += elapsed;
    // 討った・着いた更新で次へ。空の持ち場で三〜五秒待たせない。
    const task = this.missionHeading(rt);
    if (rt.objectives.find((o) => o.id === 'main')?.text !== task) rt.obj('main', task, 'main');
    rt.objProgress('main', '');
    // 先手だけで敵を退けても、本人が持ち場へ進むまでは目標を果たさない。
    // 道を押して通り過ぎた場合は、上の passed で到着とする。
    // 11/14 クラウドゆ act bot：柵の口の段が 98秒から 1080秒まで終わらず時切れ（本人は柵の口の 35m 手前 (63,7) で斬り合い続け、残る守兵が柵の内に残った）。
    //   段から二百四十秒、本人が柵の口の四十五歩内なら、残る守兵は屋敷へ退く。
    // 退き始めただけでは達成にせず、本人が柵の口へ進んでから次の段へ移る。
    // 11/18 クラウド（田野の持ち主）：act bot 一回で『殿の二の手』の段が 57→327秒 と長引いた（残る一人二人を探して谷道をさまよう）。
    //   殿・谷道・坂の段も、百五十秒たって本人が持ち場の四十五歩内なら、残る無名の守兵は天目山の方（東）へ落ちる。普段の段は五十秒前後で変わらない。
    const lateT = C.s.phase === 'fence' ? 240 : C.s.phase === 'tano' ? 180 : C.s.phase === 'oi' || C.s.phase === 'valley' || C.s.phase === 'narrow' || C.s.phase === 'saka' ? 150 : Infinity;
    // 01/02 12:50 UTC クラウド 田野の持ち主（act bot --mobile 描かず 1232-2 POSLOG 2秒：屋敷の段 272〜452秒＝百八十秒、本人は平屋敷の印の八〜十一m (121〜124,-5) に着いたまま討29 で増えず、
    //   二十五m 内に戦える敵は零。段は百八十秒の落とし（late）でやっと締まり、その後の続きの段と逆寄せが十四分の打ち切りに押し出された）：
    //   根＝屋敷の段の clear は守兵の組の全部（F.defenders）を見るので、本人より前（x が本人−30 より東）の二十m より遠い所で寄れない無名の守兵が一人でも残ると、落としの百八十秒まで締まらない。
    //   → 屋敷の段だけ、本人が印の十二m 内（屋敷の内）に着いて三十秒たち、二十m 内に戦える敵が居なければ、その時に落とし（late）と同じ手を使う（名の無い二十m より遠い守兵だけ天目山へ落ちる）。
    //   人数・湧き・強さ・出し入れ・描く物は同じ。着かない間・斬り合う間は前の百八十秒のまま・?k0102tl=0 で前・紙 docs/specs/tano_0102tl.md
    if (C.s.phase === 'tano' && !K0102TL_OFF) {
      // 13:45 同（留めの試し：bot が印の十二m の縁を出入りし、続けて三十秒が一度も届かず入り 182秒・切り 186秒で同じだった）
      //   → 続けてでなく、屋敷の内で印の二十五m 内・二十m 内に戦える敵が無い秒を足し合わせて三十秒（斬り合う間は足さない）
      if (inside && distance < 25 && !clear && !(C.enemyDistance < 20)) { C._tlSum = (C._tlSum || 0) + elapsed; if (C._tlSum > 30 && C._tlAt == null) C._tlAt = rt.t - 31; }
    }
    // 01/02 15:45 UTC クラウド 田野の持ち主（act bot --mobile 1247-2：崖道の段 60〜691秒＝六百三十一秒。本人は崖道の印 (22,2) を越えて柵の前 (90,10) へ出て、
    //   印から六十八m 先・二十m 内に戦える小宮山の衆が無いので、百五十秒の落とし（late）の『印の四十五m 内か敵の二十m 内』に当たらず掛からなかった）：
    //   谷道・崖道・坂の段は、本人が印を越えて先（道の上・屋敷の手前）へ出ていれば、印の四十五m 内と同じに数える。百五十秒・名のある者の三十秒は同じ（?k0102ps=0 で前・紙 docs/specs/tano_0102ps.md）
    const ahead = !K0102PS_OFF && (C.s.phase === 'oi' || C.s.phase === 'valley' || C.s.phase === 'narrow' || C.s.phase === 'saka') && p.x >= C.at.x && p.x < 104;
    const late = rt.t - C.t0 > lateT && (distance < 45 || ahead || C.enemyDistance < 20) || (C._tlAt != null && rt.t - C._tlAt > 30);
    if (late && !clear) for (const g of C.s.phase === 'tano' ? F.defenders : C.groups) for (const u of g.units) {
      if (tanoFighter(u) && !u.name && (C.s.phase !== 'tano' || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 20)) { u.fleeing = true; u.target = null; }
      // 名のある守兵が遠くの障害物で止まると、無名兵の退きだけでは段が閉じない。
      // 長引いた後も動かず、本人とも味方とも打ち合っていない場合に限り退かせる。
      if (!tanoFighter(u) || !u.name) continue;
      if (u.atk || (u.swing && !u.swing.done)) { u._tanoLateSt = null; continue; }
      const st = u._tanoLateSt;
      if (!st || Math.hypot(u.pos.x - st.x, u.pos.z - st.z) > 1) u._tanoLateSt = { x: u.pos.x, z: u.pos.z, t: rt.t };
      else if (rt.t - st.t >= 30) { u.fleeing = true; u.target = null; u._tanoLateSt = null; }
    }
    // 12/26 00:55 UTC クラウド 田野の持ち主（K1497・act bot 0007：殿の二の手 十一秒・鳥居畑の坂 五秒で先手の刃だけで段が締まる＝二倍の固さでは足りない）：
    //   殿・下手・崖道・坂の段で本人（と本人の組）の討ちが二つ（大きい組は四つ）に届かない間は、残り三人（五人）以下の守兵を本人でない刃に六倍固くし、最後は本人が斬って締める。
    //   人数・湧き・出し入れ・描く物は触らない。百五十秒の落とし（late）はそのまま（?k1226tl=0 で前）
    if (!K1226TL_OFF && !clear && (C.s.phase === 'oi' || C.s.phase === 'valley' || C.s.phase === 'narrow' || C.s.phase === 'saka')) {
      // 01:10 同（bot 0045・0050・0053：殿の二の手は二十人の組で六〜十三秒＝二つの討ちでは軽い）：十五人より大きい組の段は本人の討ち四つ・残り五人以下に
      let left = 0, all = 0;
      for (const g of C.groups) if (g) { all += g.units.length; for (const u of g.units) if (tanoFighter(u) && !u.fleeing) left++; }
      const need = all >= 15 ? 4 : 2;
      // 12/27 09:50 UTC クラウド 田野の持ち主（K1497・act bot 0857〜0900 の三本：下手の後、崖道→坂→柵の口が六〜二十二秒ごとに〔済〕＝易しい段が続く。0857 は崖道 九秒・坂 六秒）：
      //   崖道（小宮山友晴の衆）と坂（安倍宗貞の衆）の段は、本人（と本人の組）の討ちが組の半ばに届くまで、残りを本人でない刃と弾に固くする（上の六倍と gunGuard の形のまま）。
      //   人数・湧き・出し入れ・描く物・本人の受ける刃・百五十秒の落とし（late）は同じ。段を束ねず一段ごとに骨を折る量を持たせる（紙 docs/specs/tano_1227ks.md・?k1227ks=0 で前）
      const needKs = !K1227KS_OFF && (C.s.phase === 'narrow' || C.s.phase === 'saka') ? Math.max(need, Math.ceil(C.groups.reduce((a, g) => a + (g?.initial || g?.units?.length || 0), 0) / 2)) : need;
      const hard = (C.playerKills || 0) < needKs && (left <= needKs + 1 || !K1226MO_OFF && C.s.m === 0 && C.s.phase === 'oi');
      for (const g of C.groups) if (g) {
        if (g._tlBase === undefined) g._tlBase = g.defMultNpc || 0;
        g.defMultNpc = hard ? Math.max(g._tlBase, 6) : g._tlBase || undefined;
        // 12/26 13:10 UTC 同（bot 1256・1300：物見の段を六倍にしても十〜十六秒・本人の討1 で締まる。殿は三秒）：味方の鉄砲の弾は百m 内の名の無い兵を一発で倒し（K644）、
        //   defMultNpc（刃だけ）を通らない。この段の守兵には同じ数の gunGuard を立て、弾も本人でない筒には同じだけ固く（本人の弾は一発のまま・?k1226mo=0 で前）
        if (!K1226MO_OFF) g.gunGuard = g.defMultNpc || undefined;
      }
      // 12/26 13:20 UTC 同（bot 1311：gunGuard を足しても物見の段は六秒・本人の討0。味方の矢は K708 で五割五分一発倒しで、刃と弾の固さを通らない）：
      //   物見六人は本人が持ち場の二十五m 内に来るまで倒れない（invuln・斬り合いと的はそのまま・消さない）。来たら外し、上の六倍と gunGuard で本人が二つ討つまで持たせる（?k1226mo=0 で前）
      // 12/26 18:50 UTC 同（act bot --mobile 1840・1847 POSLOG：物見の生き残りが谷道を西へ下り (-77→-116)、本人がそのすぐ脇 (二m) で斬っても
      //   持ち場の印 (-48,1) から二十五m の外なので invuln のまま。百五十秒の落としまで段が締まらず〔段1 が百七十〜二百二十秒・本人の討0〕）
      //   → 本人がその兵の二十五m 内なら、持ち場の印から遠くても外す（?k1226mn=0 で前）
      if (!K1226MO_OFF && C.s.m === 0 && C.s.phase === 'oi') for (const g of C.groups) if (g) for (const u of g.units) if (u.alive) u.invuln = distance > 25 && !u.fleeing && (K1226MN_OFF || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 25);
    }
    // 12/28 14:10 UTC クラウド 田野の持ち主（K1497・k1489_flow の walk＝印へ歩くだけで一度も振らない：物見→殿→二の手→下手→控えの五段が討0 のまま 58・93・112・239秒で〔済〕＝味方の矢と弾が
    //   六倍の固さ〔刃だけ・矢は K708 の一発倒し〕を抜けて残りを倒していた）：谷道の五段（oi・valley）は、共通の関 ownTask（k1489_task.js・残りが足りなくなれば味方の刃・矢・弾で倒させず本人に残す・
    //   二十五秒進まなければ近い一組を本人へ）を通るまで締めない。人数・湧き・出し入れ・描く物は同じ。崖道・坂（名のある将の段）は前のまま（?k1228ow=0 で前・紙 docs/specs/tano_1228ow.md）
    const own = K1228OW_OFF || C.s.kind !== 'hold' || (C.s.phase !== 'oi' && C.s.phase !== 'valley') ? true
      : ownTask(rt, 'tano-dp' + F.dp.i, C.groups.reduce((a, g) => a + (g?.initial || g?.units?.length || 0), 0) >= 15 ? 4 : 2, C.groups);
    // 01/02 03:50 UTC クラウド 田野の持ち主（act bot --mobile 0329・0337 POSLOG：四郎作の下手・控えの段で守兵が味方の刃と矢で皆倒れ〔敵0〕、本人は印の上で
    //   共通の ownTask が次の組を呼ぶまでの二十秒なにも起きず★★〔146秒・K175〕）：谷道の段で守兵が尽きて本人の討ちが0の時は、二十秒を待たずにすぐ近い組を呼び、
    //   先手の大将が一声かける（一段に一度・台詞一つ・人数・湧き・描く物は同じ・本人が討たないと進まないのは同じ・?k0102ng=0 で前・紙 docs/specs/tano_0102ng.md）
    if (!K1228OW_OFF && !K0102NG_OFF && own !== true && C.s.kind === 'hold') {
      const O = rt._own89;
      if (O && O.key === 'tano-dp' + F.dp.i && !O.ok && O.gone != null && !O.have && !O._tanoNg && !C.groups.some((g) => g?.units?.some((u) => u.alive && !u.gone))) {   // 物見の invuln（遠い間）は尽きたに数えない
        O._tanoNg = true; O.gone = Math.min(O.gone, rt.t - 20.5);
        rt.say('滝川益重', '新手が来るぞ。槍を揃えて迎えよ！', 3);
      }
    }
    if (near && clear && ready && own) {
      // 間に合わなかった段は手柄を付けず、敵を退けた先手に続く。
      if (C.s.kind !== 'move' && (C.support >= 3 || C.playerKills)) {
        const label = C.s.phase === 'valley' ? '谷道の先手を支えた' : C.s.phase === 'narrow' ? '四郎作の崖道を開いた' : C.s.phase === 'fence' ? '鳥居畑の柵の口を押さえた' : '屋敷の奥への道を押さえた';
        rt.award((t) => t.side.push(label), label);
      } else if (C.s.kind === 'move') rt.award((t) => { t.special = { label: '谷道の先手に合流した', pts: 5 }; }, '谷道の先手に合流した');
      this.next(rt);
    }
  },
  win(rt) {
    const F = rt.flags;
    if (F.ending) return;
    if (!rt.player.u.alive || F.defenders.some(tanoFightingAhead(rt))) return;
    // 続きの段へ進む際に置き去りと判定した守兵は、結末でも谷道へ退かせる。
    for (const g of F.defenders) if (fighting(g)) for (const u of g.units) {
      if (tanoFighter(u)) { u.fleeing = true; u.target = null; }
    }
    F.ending = true; rt.setPhase('end'); rt.unmark('dp'); rt.unmark('tanoEnemy'); rt.unzone('dp'); rt.unmark('turn'); rt.objRemove('dp');
    // 父子の姿と屋敷の火を八秒見せてから結末へ。最期の言葉や決闘は作らない。
    F.lastView = true;
    rt.banner('田野の柵を押さえた', '追わず、組をそろえよ');
    for (const g of F.oda) { g.order = 'hold'; g.path = null; g.onArrive = null; g.frontlineMobilize = false; }
    // 11/14 K295（信長の合戦図鑑の天目山）：林の中で、少ない勝頼の一行を滝川の手が取り囲む。
    // 絵の兵は作らず（K285 noFake）、本物の味方の組を屋敷の柵の北・西の口・東の隅へ分けて止め、三方から囲む形にする。
    // 一益の指揮所（taki）は床几から動かさない。屋敷の中へは入れず、自分が庭へ入る口（西の門）は空ける。
    // 11/17 クラウド（田野の持ち主）：鉄砲組の東の持ち場（148,-8）は柵の外で、庭の中からは西の口へ戻るか東へ進むかで行き来し、
    //   西の口（109,0）に六人が重なって止まった（act bot 331秒）。庭の中の南東の隅（家の四隅を回って届く）へ置き、東から囲む。
    for (const [g, x, z] of [[F.front, 124, -19], [F.kawa, 98, 9], [F.tgun, 139, 10]]) {
      if (!g || !fighting(g) && !g.units?.some((u) => u.alive)) continue;
      g.anchor = { x, z }; g.facing = Math.atan2(124 - x, 1 - z);
      // 11/14 クラウドa2（K295 残り「組の兵が持ち場に並んで囲む形が見える事」）：縦の列（column）や槍衾の奥行きのままだと
      //   柵の外に細く散って囲みに見えなかった。二段の横の列（line）にして、屋敷へ向けた壁として並べる。
      const n = g.units.filter((u) => u.alive).length;
      g.noAI = true; g.focus = null; g.formation = 'line'; g.colW = null; g.width = Math.max(4, Math.ceil(n / 2)); g.spacing = 1.6; g.rankSpacing = 1.6;
      // 11/18 04:00（田野の持ち主）：act bot で後ろの手（41人）が谷道（-90,-1）に残ったまま持ち場だけ二百歩先へ移り、hold のまま一点に重なって止まった。
      //   隊の真ん中が四十歩より遠ければ、谷道を歩いて来させ、着いてから横の列に並べる。
      const live = g.units.filter((u) => u.alive);
      const cx = live.reduce((a, u) => a + u.pos.x, 0) / Math.max(1, live.length), cz = live.reduce((a, u) => a + u.pos.z, 0) / Math.max(1, live.length);
      if (live.length && Math.hypot(cx - x, cz - z) > 40) {
        g.anchor = { x: cx, z: cz };
        const width = g.width, face = Math.atan2(124 - x, 1 - z);
        roadOrder(g, x, z, 'line');
        const arrive = g.onArrive;
        g.onArrive = () => { arrive?.(); g.formation = 'line'; g.colW = null; g.width = width; g.facing = face; g.noAI = true; g.focus = null; };
      }
    }
    rt.obj('tanoGather', '田野の平屋敷の庭で組をそろえ、最期を見届けよ', 'main', true);
    tanoSignal(rt, 'tomare', F.taki, '合図：間を空けた鉦二つ。止まれ', 'tanoGather');
    rt.say('滝川の組頭', '鉦二つは止まれの合図じゃ。追わず、組をそろえよ', 3.5);
    rt.after(4, () => {
      if (rt.over || !rt.player.u.alive) return;
      rt.obj('tanoGather', '田野の平屋敷の庭で組をそろえ、最期を見届けよ', 'main', true);
      tanoSignal(rt, 'atsumare', F.taki, '合図：法螺貝の長い二声。集まれ', 'tanoGather');
      rt.say('滝川の組頭', '法螺の二声で平屋敷の庭へ集まれ。家の北脇を通れ。勝頼父子を見届けよ', 3.5);
    });
    const witness = () => {
      if (rt.over || !rt.player.u.alive) return;
      // 屋敷の入口や壁の向こうで八秒待つだけでは、三人の最期を見届けた事にしない。
      // 操作と行き先を保ち、三人の姿が届く所へ進んでから結末を始める。
      const p = rt.player.u.pos;
      // 見届けに足元の通行判定を使うと、低い俵や段差でも結末が止まる。
      // 柵内で三人全員が近く、屋敷の壁を隔てない事を確かめる。移動の当たりは変えない。
      // 11/18 クラウド（田野の持ち主 02:30）：act bot 一回で、本人が見届けの印（136,-10）に立ったまま十分余り最期が始まらず、
      //   十八分の打ち切りで任務失敗（三人のうち誰かが押されて十二歩の外か壁の陰へ出た）。印に四歩内で二十秒立てば、三人の居所が見える所に居るとして始める。
      // 11/18 03:58（同じ持ち主）：act bot が印のまわり（133〜137, -6〜-11）を回り、四歩の外へ一瞬出るたびに数え直して十三分止まった（任務失敗）。
      //   印から六歩内に居た時を足していき、外へ出ても零へ戻さない。
      const atMark = inYard(p.x, p.z) && Math.hypot(p.x - YARD_WITNESS.x, p.z - YARD_WITNESS.z) < 6;
      F.witnessWait = (F.witnessWait || 0) + (atMark ? 0.5 : 0);
      // 11/28 クラウド 田野の持ち主（act bot「印に着いても6秒なにも起きない」K175）：印に着いたその時に一益の組頭の声を一つ出し、
      //   印に居た時が五秒に届けば始める（前は二十秒）
      if (atMark && !F.witnessSaid) { F.witnessSaid = true; rt.say('滝川の組頭', '勝頼父子が庭に出られた。槍を伏せ、見届けよ', 3.2); }
      // 11/28 クラウド 田野の持ち主（K582・act bot 0827：本人が柵の西の口と北の柵 (102〜110, -3〜-14) を行き来して庭へ入れず、
      //   648秒の勝ちから2080秒の打ち切りまで最期が始まらず任務失敗）。入口で詰まっても進めるよう、
      //   四十五秒後は屋敷の四十歩内まで来ていれば始める。遠くで待つだけでは見届けた事にしない。
      F.witnessT0 ??= rt.t;
      // 12/10 クラウドか（おかしい所 773・act bot --mobile 0203：本人が柵の西の口の外 (96,-4) で寄せの残りと突き合い、印まで 40.4m で
      //   四十歩の内に一歩足りず、435秒から 2080秒の打ち切りまで最期が始まらず任務失敗）。始めた時は本人を幕の南の口へ移すので、
      //   四十五秒後は六十歩内・二分後はどこに居ても始める（?k773=0 で前）
      const wd = Math.hypot(p.x - YARD_WITNESS.x, p.z - YARD_WITNESS.z), wt = rt.t - F.witnessT0;
      const overdue = K773 ? wt >= 45 && wd < 60 || wt >= 120 : wt >= 45 && wd < 40;
      if (!overdue && F.witnessWait < 5 && (!inYard(p.x, p.z) || F.principals.units.some((u) =>
          Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 12 || crossesHouse(p, u.pos) || crossesCurtain(p, u.pos)))) {
        rt.after(0.5, witness);
        return;
      }
      for (let i = 0; i < F.principals.units.length; i++) {
        const u = F.principals.units[i];
        // 居所から瞬間移動させず、その場で倒れる。討ち取りには数えない。
        // 自害は筋書き。不死身を外してから倒す（bot の「不死身のはずの武将が討たれた」の取り違えを出さない）。
        // 11/18 クラウド（田野の持ち主 09:45・journey 3:50/4:30）：三人が同じ横倒れで同時に崩れていた。
        //   北条夫人が先に（膝から崩れる）、続いて信勝（前へ伏す）、最後に勝頼（膝をついて前へ・ゆっくり）。一・二秒ずつ間を置く。
        const kind = i === 2 ? { kind: 'crumple', side: -1, pace: 1.4, fwd: false } : i === 1 ? { kind: 'forward', side: 1, pace: 1.2, fwd: true } : { kind: 'crumple', side: 1, pace: 2, fwd: true };
        const delay = i === 2 ? 0 : i === 1 ? 1.2 : 2.4;
        const die = () => {
          if (!u.alive) return;
          u.invuln = false;
          u.alive = false; u.hp = 0; u.deadT = 0; u.atk = null; u.swing = null; u.target = null;
          u.death = { ...kind, t: 0, floor: true };
          if (u.human) u.human.still = false;
        };
        if (delay) rt.after(delay, die); else die();
      }
      F.principalsDead = true;
      // 12/05 20:50 クラウド 田野の持ち主（⑥写真 act bot 描く 2031_3：最期の肩越しで、本人の左後ろ四m に残った武田の足軽の槍が
      //   画面の左下から右上へ斜めに大きく横切り、「武田家 滅亡」と父子の場を切った）。史実でも残った近習は主に殉じた（土屋昌恒ら）
      //   → 父子が倒れた後、本人から十八歩内に立つ武田の侍・足軽（父子を除く）を、一人ずつ間を置いてその場で崩す。討ち取りには数えない
      {
        let k = 0;
        for (const u of rt.army.units) {
          if (u.team === 0 || !u.alive || u.civ || u.isStruct || F.principals.units.includes(u)) continue;
          if (Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) > 18) continue;
          const wait = 2.8 + Math.min(k++, 8) * 0.45;
          rt.after(wait, () => {
            if (!u.alive) return;
            u.invuln = false;
            u.alive = false; u.hp = 0; u.deadT = 0; u.atk = null; u.swing = null; u.target = null; u.moveTo = null;
            u.death = { kind: 'crumple', side: k % 2 ? 1 : -1, pace: 1.6, fwd: true, t: 0, floor: true };
            if (u.human) u.human.still = false;
          });
        }
      }
      // 11/18 クラウド（田野の持ち主・⑥初めての目）：見届けの印から肩越しの目が陣幕の壁を向いたまま勝利になり、最期の場が画面に無かった。
      //   倒れた父子の方へ本人を向け、肩越しの目をその向きへ戻す（一度だけ・字は足さない）。
      {
        const pu = rt.player.u.pos, q = F.principals.units[0].pos;
        // 12/05 クラウド 田野の持ち主：幕や家の向こうから始まった時（四十五秒の待ち切れ・印に五秒）は、本人を陣幕の内へ移してから向ける。
        //   描かずの足跡（0958）：本人が幕の西の口際 (132.9,-9.3) に立ち、父子は南の口 (138〜140,-4〜-7)。線は口を通るが肩越しの目が幕の外に出て布しか映らなかった
        //   → 本人が幕の内の奥（x134〜142・z-12.5〜-7）に居ない時は、父子から四歩の (137,-9.5) へ移す（目も幕の内に入る）
        // 12/05 14:45 クラウド 田野の持ち主（act bot 描く 1430_3：本人が幕の内の奥に居て、父子（南の口際）へ向けた肩越しの目が北の布の壁の外へ出て、
        //   手前いっぱいの幕越しにしか場が写らなかった）。幕は十一×八m で、内のどこに立っても四m 余り後ろの目は布の外へ出る
        //   → 立ち所を南の口の外 (138.3,-0.6) に変え、口越しに北へ向く（目は幕の外の空いた庭・父子と奥の武田菱の壁が正面に入る）
        if (!(pu.x > 135.5 && pu.x < 141.5 && pu.z > -2.5 && pu.z < 1.5) || F.principals.units.some((u) => crossesCurtain(pu, u.pos) || crossesHouse(pu, u.pos))) {
          pu.x = 138.3; pu.z = -0.6; pu.y = rt.world.heightAt(pu.x, pu.z);
          if (rt.player.u.mesh) rt.player.u.mesh.position.copy(pu);
          rt.player.u.moveTo = null;
        }
        // 12/05 12:55 クラウド 田野の持ち主（act bot 1240 の終わりの写真：真っすぐ父子へ向けると、四歩先に倒れた父子が
        //   肩越しの目の真ん中に立つ本人の体の陰に隠れ、空の庭しか映らなかった）→向きを〇・四五ずらし、父子を本人の脇に映す
        //   描かずの数え（1300）：一人目へ向けてずらすと三人は −27°・−21°・0° で、三人目がまだ本人の陰 → 三人の真ん中へ向けてからずらす
        const PU = F.principals.units, cx = PU.reduce((a, u) => a + u.pos.x, 0) / PU.length - pu.x, cz = PU.reduce((a, u) => a + u.pos.z, 0) / PU.length - pu.z;
        rt.player.yaw = (Math.hypot(cx, cz) > 0.5 ? Math.atan2(cx, cz) : Math.atan2(q.x - pu.x, q.z - pu.z)) + 0.45; rt.player.camYawOff = 0;
      }
      // 11/18 クラウド（journey 4:30「勝頼の床几と倒れた旗」）：庭の武田菱の幟が一秒かけて地へ倒れる。字は足さない。
      const fall = F.lastNobori;
      if (fall && !fall.userData.fallen) {
        fall.userData.fallen = true;
        const z0 = fall.rotation.z;
        for (let k = 1; k <= 12; k++) rt.after(k * 0.09, () => { fall.rotation.z = z0 + 1.42 * (k / 12) ** 2; });
      }
      const st = F.lastShogi;
      // 12/05 18:40 クラウド 田野の持ち主（journey 175 行の残り「最期の写真で幕の間の宙に小物が浮いて見えた」）：倒れた床几は z 1.35・持ち上げ 0.25 で、
      //   一番低い脚の先が地から六糎余り浮いていた（床几の形＝脚の先 x±0.19・座の縁 x±0.23 高さ0.5 で数えた）。脚の先と座の縁が両方地に着く傾き 1.49 に、持ち上げを脚の先の深さ 0.185 に
      if (st && !st.userData.fallen) { st.userData.fallen = true; st.rotation.z = 1.49; st.position.y += 0.185; }
      rt.objDone('main');
      rt.say('使番', '勝頼、信勝、北条夫人。この田野で命を絶たれた由', 4);
      rt.banner('武田家の終わり', '勝頼・信勝・北条夫人は田野で果てた。新羅三郎以来の武田家が絶えた');
      // 最期を見届けてから語りを待つ。入口で待った時間を語りの時間から引かない。
      rt.after(5, () => {
        if (rt.over || !rt.player.u.alive) return;
        rt.say('語り', '甲斐の戦は終わった。およそ三か月後、舞台は京の本能寺へ移る', 4);
        // 11/18 クラウド（田野の持ち主 09:30・journey 4:30「侍たちが膝をつく」）：屋敷の近く三十歩内の味方の侍・足軽が、
        //   近くに立つ敵がいなければ得物を収めて膝をつく（追わない静けさ）。字は足さない。射手・使番・本人は除く。
        const pp = rt.player.u.pos;
        const foeNear = (u) => rt.army.units.some((e) => e.team !== 0 && e.alive && !e.fleeing && !e.civ && Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) < 15);
        for (const u of rt.army.units) {
          if (u.team !== 0 || !u.alive || u.isPlayer || u.isStruct || u.civ || u.mounted || u.type === 'gun' || u.type === 'bow' || u.type === 'porter') continue;
          if (Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) > 30 || foeNear(u)) continue;
          u._crouch = true; u.target = null; u.atk = null; u.moveTo = null;
        }
      });
      // 語りの四秒を聞き終えてから勝利へ進む。
      rt.after(9, () => {
        if (rt.over || !rt.player.u.alive || !F.principalsDead) return;
        rt.objDone('tanoGather');
        rt.award((t) => { t.main = true; t.special = { label: '谷道から田野の柵へ攻め込んだ', pts: 20 }; }, '田野の柵を押さえた');
        // 最期を見届けた後に共通の逆寄せを始めると、終幕の下知と衝突して終われない。
        // 谷道から続きの段までの戦いを終えた後は、語りを聞いてそのまま締める。
        rt._k780j = { ...rt._k780j, done: true };
        rt.finish({ scriptedEnd: true }, 4);
      });
    };
    rt.player.u.invuln = true;
    rt.after(8, witness);
  },
  update(rt, dt) {
    tanoLiftUnits(rt, dt);
    // 12/28 08:40 UTC クラウド 田野の持ち主（K189 名のある将のとどめは本人・00:50 の行 act bot 0043-2：安倍宗貞を本人が十三m に居るのに待ち百八十一秒が切れて味方が討ち、坂の段が三百六十七秒に延びた。
    //   01:25 の行 0027-2：崖道の小宮山友晴を味方が八十二m で討った）。根＝共通の heroFinishCap の待ちは命が下限に届いた刻から数え、本人が来ても数え直さない。
    //   → 共通の一か所は全戦に効くので触らず、この戦の二人（安倍宗貞・小宮山友晴）だけ：小宮山にも安倍と同じ間合い百五十m・待ち百八十秒（k1228ko）、
    //   本人が二十五m 内に来たら残りの待ちを少なくとも六十秒にする（k1228hn）。本人が離れれば元の秒で切れるので段は止まらない。人数・湧き・強さ・描く物は触らない。?k1228hn=0 で前
    if (!K1228HN_OFF && !(rt.flags.tanoHnAt > rt.t)) {
      const F = rt.flags, A = rt.army, Pu = rt.player?.u;
      F.tanoHnAt = rt.t + 0.5;
      if (!F.tanoHnU) F.tanoHnU = A.units.filter((u) => u.alive && (u.name === '安倍宗貞' || u.name === '小宮山友晴'));
      for (const u of F.tanoHnU) {
        if (!u.alive) continue;
        if (u.name === '小宮山友晴' && u.heroReach == null) { u.heroReach = 150; u.heroWaitS = 180; }
        if (u.heroWaitT != null && Pu?.alive && Math.hypot(Pu.pos.x - u.pos.x, Pu.pos.z - u.pos.z) < 25) u.heroWaitT = Math.max(u.heroWaitT, A.time - Math.max(0, (u.heroWaitS ?? 180) - 60));
      }
    }
    // 12/05 12:05 UTC クラウド 田野の持ち主（act bot 描く 1142_3・足跡 1152）：続きの段の始め（225秒）に幕の内へ出る庭の近習に押され、
    //   勝頼父子が居所 (138,-6) から幕の北の奥 (142,-13) へ寄ったまま戻らず、最期の時の肩越しの目が幕の北の壁を向いた。
    //   居所の組は考えない組（noAI）なので、一秒に一度、居所から一m 半より離れた者を自分の席へ歩いて戻す（人は足さない・減らさない）。
    { const F = rt.flags, P = F.principals;
      if (P && !F.principalsDead && !(F.tanoHomeAt > rt.t)) {
        F.tanoHomeAt = rt.t + 1;
        if (!F.tanoHome) F.tanoHome = P.units.map((u) => ({ x: u.pos.x, z: u.pos.z }));
        P.units.forEach((u, i) => {
          const h = F.tanoHome[i];
          if (!h || !u.alive || u.dying) return;
          const d = Math.hypot(u.pos.x - h.x, u.pos.z - h.z);
          if (d > 1.5) { u.moveTo = h; u.target = null; u.atk = null; }
          else if (u.moveTo === h && d < 0.6) u.moveTo = null;
        });
      }
    }
    // 11/28 20:50 UTC クラウド 田野の持ち主（act bot 2042 の746秒「兵が戦場の外に出た」敵の足軽 (231,111)・(231,110) 六回）：
    //   高遠と同じく、一秒に一度、本人のほかの兵を戦場の端（moveLim）の三歩内へ戻す（人は足さない・減らさない）
    { const F = rt.flags;
      if (!(F.tanoEdgeAt > rt.t)) {
        F.tanoEdgeAt = rt.t + 1;
        const L = (rt.world?.def?.moveLim || 176) - 3;
        for (const u of rt.army.units) {
          if (!u.alive || u.gone || !u.pos || u.isPlayer) continue;
          const x = Math.max(-L, Math.min(L, u.pos.x)), z = Math.max(-L, Math.min(L, u.pos.z));
          if (x !== u.pos.x || z !== u.pos.z) { u.pos.x = x; u.pos.z = z; u.warpedOnce = true; if (u.mesh) u.mesh.position.x = x, u.mesh.position.z = z; }
          for (const k of ['moveTo', '_farWant']) { const m = u[k]; if (m && Number.isFinite(m.x) && (Math.abs(m.x) > L || Math.abs(m.z) > L)) u[k] = { ...m, x: Math.max(-L, Math.min(L, m.x)), z: Math.max(-L, Math.min(L, m.z)) }; }
          // 12/05 04:50 UTC クラウド 田野の持ち主（act bot --mobile 描かず 0432 の足跡）：崩れて逃げた武田の兵が谷の崖・柵の隅で詰まり、
          //   本人の二十五m 内に百〜二百三十秒残った（庭の近習 (86,8)・崖の弓衆 (126,15)・物見櫓の守り (70,7)）。共通の leaveField はカメラの四十五m 内では外さないため、
          //   続きの段の「無傷で三十五人」の討ち取りの一部がこの動かない逃げ手だった。逃げて二十五秒を過ぎ画面の外にいる者、六十秒を過ぎ十二m より遠い者は逃げ切ったとして外す
          //   （名のある将・父子の居所・本人の討ち取りの的の段の兵（逃げていない者）は外さない）。
          if (u.team === 1 && u.fleeing && !u.name && !u.isStruct && u.group !== F.principals && u.fleeT != null) {
            const age = rt.army.time - u.fleeT, cd = u.camD ?? 99;
            if ((age > 25 && u.offscreen && cd > 6) || (age > 60 && cd > 12)) (F._tnGone ||= []).push(u);
          }
        }
        // 回しながら units を減らさない（外すのは回し終えてから）
        if (F._tnGone?.length) { for (const u of F._tnGone) if (u.alive && !u.gone) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } } F._tnGone.length = 0; }
      } }
    // 11/28 19:50 UTC クラウド 田野の持ち主（K564）：mem=4 の描かずの数えで始めの百二十秒が 216〜222（予算205）。行軍の列十八人と、
    //   本人から遠い・カメラの後ろで持ち場に待つ後備えの名の無い徒の兵を外す（先手・後ろの手・名のある将・旗・斬り合いは減らさない）。記憶の多い端末とパソコンは今まで通り
    //   20:45 同（30〜60秒 217〜223 の残り）：本人から九十〜百十m の後備え（2一・2二・6一・10二）が六人のまま残った → 九十m 外で見えない組は四人まで（loFar）。
    //   『滝川一益と近習』は外さない（外すと供回りの足し（lord_retinue.js）が「一人きりの将」と見て五秒ごとに四〜七人を作り直し、外しと足しが回り続けた）
    //   11/29 00:50 UTC 同（K564・iPhone 高）：iPhone の Safari は記憶の量を返さず（MEM_BUDGET.real が空）上限が効かなかった。--mobile の描かずの数えで
    //   始めの百五秒が 262〜266（携帯の上限 250 を越える）→ 山中城と同じく cap:250 を渡す（記憶の量を返す端末は今まで通りその予算）
    //   11/30 stall_kick 係 Mac（K659）：三秒の見回りの合間に寄せが出て --mobile 300秒の山 252（上限250越え）→ 十人下の 240 で外す（長久手の memTrim と同じ余り）
    //   11/30 stall_kick 係 Mac（K659）：cap 240 でも始めの5〜35秒が 252〜253 のまま。その時の組を数えると、外せる組（九十m 外・見えない所）が無く、
    //   味方は本人の三十m 内・敵は skip（これから斬る相手）。携帯（記憶の量を返さない iPhone も）で 250 を越える間だけ、三十m 前後で待つ『滝川の後備え』（七人の小組）を五人まで減らす
    if (TANO_TOUCH && rt.player?.u && rt.army && ((rt.flags._tnRbT = (rt.flags._tnRbT || 0) - dt) <= 0)) {
      rt.flags._tnRbT = 1;
      let over = -250; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') over++;
      for (const g of rt.army.groups) {
        if (over <= 0) break;
        if (g.team !== 0 || g.order !== 'hold' || !/^滝川の後備え/.test(g.name || '') || !g.units) continue;
        const us = g.units.filter((u) => u.alive && !u.gone);
        if (us.some((u) => u.atk || (u.target && u.target.alive))) continue;
        const cut = us.filter((u) => !u.name && !u.isPlayer && !u.mounted && !u.stdHeld && !u.isStandard && !u.keep && u.type !== 'busho').reverse();
        for (let k = 0; k < cut.length && over > 0 && us.length - k > 5; k++) { try { rt.army.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
      }
    }
    try { takatoMemCap(rt, dt, { cap: 240, loFar: 90, skip: (g) => g === rt.flags.front || g === rt.flags.kawa || g === rt.flags.taki || g.team !== 0 }); } catch (e) { /* そのまま */ }
    // 11/28 クラウド 田野の持ち主（K582・act bot 0740・0744・0748 の96・206・506秒 ★★）：『滝川の後備え 14 一』七人が本人から遠い (-208,-41) で
    //   attack のまま行き先の七〜二十五m 手前で一点に重なって止まった（遠くの軽い計算）。有岡と同じく、本人から四十五m より遠い味方の後備えが
    //   六秒一・五 m も動かなければ、その場を持ち場にして槍の並びで構えさせる（近づけば今までどおり動く・人数は変えない）。
    // 12/12 クラウド 田野の持ち主（重さ・全アカウントの最優先）：この止まりの見張りは毎コマ全部の組で g.center() と
    //   重なりの二重の回し（兵×兵）と小箱 _tanoRearSt を作っていた。判定は六秒・三m の物差しなので、〇・五秒ごとで同じ答え
    { const P0 = rt.player?.u?.pos;
      if (P0 && !rt.over && (rt.flags._tnStallT = (rt.flags._tnStallT || 0) - dt) <= 0 && (rt.flags._tnStallT = 0.5)) for (const g of rt.army.groups) {
        // 11/28 09:58 クラウド 田野の持ち主：続きの段で『滝川の後ろの手』四十二人も (116,4) で attack のまま重なって止まった（act bot 0951-3 の312秒 ★★）→続きの段の間は後ろの手にも同じ手
        // 11/28 11:05 クラウド 田野の持ち主（act bot 1053-2 の854秒 ★★）：終わりの段で、続きの段の残りの敵『土屋の旗本』五人も (178,129) で attack のまま重なって止まった→終わりの段の間は遠い敵の組にも同じ手
        // 11/28 15:45 クラウド 田野の持ち主（act bot 1531 の618秒 tano ★★）：続きの段の後、敵『秋山の槍組』十一人が (102,38) で attack のまま行き先の二十四m 手前で一点に重なって止まった
        //   → 続きの段の間と後は、敵の組でも兵の半分より多くが〇・六m 内に重なっていれば同じ手（本人から二十五m より外・止まりは三m で六秒・下の置き直しで散らす）
        const moreFoe = g && g.team !== 0 && (rt.flags.k652m === 'on' || rt.flags.k652m === 'done') && g.order === 'attack' && !g.routed && g.count >= 4 && (() => {
          const us = g.units.filter((u) => u.alive && !u.gone && !u.atk && !u.downed);
          return us.filter((u) => us.some((o) => o !== u && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 0.6)).length * 2 > us.length;
        })();
        if (moreFoe) {
          const c = g.center(), st = g._tanoRearSt;
          if (Math.hypot(c.x - P0.x, c.z - P0.z) < 25 || !st || Math.hypot(c.x - st.x, c.z - st.z) > 3) { g._tanoRearSt = { x: c.x, z: c.z, t: rt.t }; continue; }
          if (rt.t - st.t < 6) continue;
          g._tanoRearSt = null;
          g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.onArrive = null; g.formation = 'yari'; g._tanoWallHold = true; continue;
        }
        const endFoe = g && g.team !== 0 && rt.flags.ending;
        const rear = g && typeof g.name === 'string' && (endFoe || (g.team === 0 && (g.name.includes('後備え') || (g === rt.flags.kawa && rt.flags.k652m === 'on'))));
        // 遠い後備えの移動中も、間引いた兵が一点に重なったまま進まないことがある。
        // 重なった移動だけを停滞の判定に含め、下の持ち場への散らしにつなぐ。
        let stuckMove = false;
        if (rear && g.team === 0 && g.order === 'move' && g.count >= 4) {
          let crowded = 0, alive = 0;
          for (const u of g.units) {
            if (!u.alive || u.gone || u.downed) continue;
            alive++;
            for (const v of g.units) {
              if (v !== u && v.alive && !v.gone && !v.downed && Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z) < 0.6) { crowded++; break; }
            }
          }
          stuckMove = crowded * 2 > alive;
          // 12/19 06:50 UTC クラウド 田野の持ち主（act bot --mobile 0636 の572秒 ★★：『滝川の後備え 7 一』十七人が (-119,-8) で move・行き先無のまま重なり 11組）：
          //   上の数え（隣が居る兵が半分より多い）は、六人ほどの塊に重なりが集まると bot の数え（徒歩の兵の〇・五m 内の組の数が人数の半分より多い）に届かず外れていた
          //   → bot と同じ組の数えでも見る（馬の侍は数えない・?k1219mv=0 で前）
          if (!stuckMove && !K1219MV_OFF) {
            const al = []; for (const u of g.units) if (u.alive && !u.gone && !u.downed && !u.mounted && !u.fleeing) al.push(u);
            let pr = 0; for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) { const dx = al[i].pos.x - al[j].pos.x, dz = al[i].pos.z - al[j].pos.z; if (dx * dx + dz * dz < 0.36) pr++; }
            stuckMove = al.length >= 5 && pr * 2 > al.length;
          }
        }
        if (!g || (g.team !== 0 && !endFoe) || !rear || (g.order !== 'attack' && !stuckMove) || g.routed || !g.count) { if (g) g._tanoRearSt = null; continue; }
        const c = g.center(), st = g._tanoRearSt;
        // 11/28 15:00 クラウド 田野の持ち主（act bot 1449-2 の101秒 narrow ★★）：『滝川の後備え 14 一』が (-187,-36) で attack のまま重なり、共通の散らし（四秒ごと）で
        //   真ん中が一・五m 余り揺れて六秒の数えが毎回やり直しになっていた → 動いたと見るのは三m から
        // 12/12 14:00 UTC クラウド 田野の持ち主（act bot --mobile 1349 の612秒 ★★：『滝川の後備え 16 二』九人が (-82,-25) で attack・行き先無のまま重なり、
        //   下の散らし（三十m から）の四秒後にまた一点へ寄った＝attack のまま止まった組を hold に直すのが四十五m より遠い時だけだった）→ 味方の後備えは三十m から hold に直す（?k1212rh=0 で前）
        if (Math.hypot(c.x - P0.x, c.z - P0.z) < (g.team === 0 && !K1212RH_OFF ? 30 : 45) || !st || Math.hypot(c.x - st.x, c.z - st.z) > 3) { g._tanoRearSt = { x: c.x, z: c.z, t: rt.t }; continue; }
        if (rt.t - st.t < 6) continue;
        g._tanoRearSt = null;
        g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.onArrive = null; g.formation = 'yari';
        // 12/19 03:55 UTC クラウド 田野の持ち主（act bot --mobile 0328 の743秒 ★★：『滝川の後備え 16 二』五人が (-69,-28) で 62秒から終わりまで attack のまま重なり、
        //   POSLOG で共通の起こし（fujin_wake の _fjWoke）が四秒ごとに持ち場を十五〜三十m 東へ移すのに、遠くの省いた考えの兵は一歩も動かず、ここで hold に直しても次の秒に attack へ戻されていた）
        //   → 味方の起こされた後備えをここで構えさせた時は、起こしの印を外し（stay も外すので共通の起こしは拾い直さない）、本人が四十五m に近づくまで hold を保つ（?k1219rp=0 で前）
        if (g.team === 0 && !K1219RP_OFF) { g._fjWoke = false; g.stay = false; g._fwSt = null; g._tanoParkAt = { x: c.x, z: c.z }; }
      } }
    // 上の構えさせた後備え（_tanoParkAt）は、本人が四十五m に入るまで、ほかの手が attack に戻しても hold に戻す（0.5秒ごと）
    { const P0 = rt.player?.u?.pos;
      if (P0 && !K1219RP_OFF && !rt.over && (rt.flags._tnParkT = (rt.flags._tnParkT || 0) - dt) <= 0 && (rt.flags._tnParkT = 0.5)) for (const g of rt.army.groups) {
        // 12/19 04:08 同（act bot 0403 の688秒 ★★：同じ 16 二 がほかの手で attack・持ち場二m のまま重なった）：本人から六十m より遠い味方の後備えが attack で、
        //   中心の四十m 内に戦える敵が居なければ、その場で構えさせて同じく保つ（近づけば外す・人数は変えない）
        if (g && !g._tanoParkAt && g.team === 0 && g.order === 'attack' && !g.routed && g.count && typeof g.name === 'string' && g.name.includes('後備え') && !g.isPlayerSquad) {
          const c = g.center();
          if (Math.hypot(c.x - P0.x, c.z - P0.z) > 60 && !rt.army.units.some((o) => o.team === 1 && o.alive && !o.gone && !o.fleeing && !o.isStruct && Math.abs(o.pos.x - c.x) < 40 && Math.abs(o.pos.z - c.z) < 40)) {
            g._tanoParkAt = { x: c.x, z: c.z };
          }
        }
        // 12/19 06:30 UTC クラウド 田野の持ち主（act bot --mobile 0615 の670秒 ★★『滝川の後備え 11 一』(-133,27) と789秒 ★★『14 二』(-174,-31)：本人から二百m 余り後ろの
        //   遠い後備えが move のまま、省いた考え（考-607秒）で一歩も進まず重なった）→ 六十m より遠い味方の後備えが move で十秒に三m も進まず、四十m 内に敵が居なければ、その場で構えさせて保つ（?k1219mv=0 で前）
        if (g && !g._tanoParkAt && !K1219MV_OFF && g.team === 0 && g.order === 'move' && !g.routed && g.count && typeof g.name === 'string' && g.name.includes('後備え') && !g.isPlayerSquad) {
          const c = g.center(), s = g._tanoMvSt;
          if (Math.hypot(c.x - P0.x, c.z - P0.z) <= 60 || !s || Math.hypot(c.x - s.x, c.z - s.z) > 3) g._tanoMvSt = { x: c.x, z: c.z, t: rt.t };
          else if (rt.t - s.t >= 10 && !rt.army.units.some((o) => o.team === 1 && o.alive && !o.gone && !o.fleeing && !o.isStruct && Math.abs(o.pos.x - c.x) < 40 && Math.abs(o.pos.z - c.z) < 40)) {
            g._tanoMvSt = null; g._tanoParkAt = { x: c.x, z: c.z };
          }
          // 12/24 13:40 UTC クラウド 田野の持ち主（act bot --mobile 1323 の546・572秒『敵を前に20秒止まった』型=敵が遠く歩けず：『滝川の後備え 16 二』(-96,-34)・『12 一』(-100,40) の
          //   一人残りが谷道の外で move のまま、四十m 内に居る歩いて届かない敵へ寄れず止まる＝上の手は四十m 内に敵が居ると外れる）→ 十八秒三m も進まず誰も打ち合っていなければ、敵が近くても構えさせて保つ（?k1224mv=0 で前）
          else if (!K1224MV_OFF && rt.t - s.t >= 18 && !g.units.some((u) => u.alive && u.atk)) {
            g._tanoMvSt = null; g._tanoParkAt = { x: c.x, z: c.z };
          }
          // 12/24 16:45 UTC クラウド 田野の持ち主（act bot --mobile 1514-2 の432秒 ★『滝川の後備え 11 一』の軽い兵一人 (-145,26) が move・行き先(-120,-4) 三十九m 先で二十秒速0・考-10.8）：
          //   組の真ん中はほかの兵が歩いて三m 余り動くので、上の組ごとの手（真ん中の止まり）が数え直しになっていた → 兵ごとに、本人から六十m より遠い軽い兵が十五秒三m も進まず
          //   誰も打ち合っていなければ、その組をその場で構えさせて保つ（?k1224um=0 で前）
          //   12/24 18:55 UTC：重さの帳の測り（始めの四十秒）で描く回数が旧 235／新 259 と一割増えたので、六十秒を過ぎてからだけ当てる（止まりは四百秒台の後備え）
          if (!g._tanoParkAt && !K1224UM_OFF && (rt.t || 0) > 60 && !g.units.some((u) => u.alive && u.atk)) {
            for (const u of g.units) {
              if (!u.alive || u.gone || u.downed || u.fleeing || !(u.qualityAbstract || u.farSim) || Math.hypot(u.pos.x - P0.x, u.pos.z - P0.z) <= 60) { TN_UM.delete(u); continue; }
              const m = TN_UM.get(u);
              if (!m || Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 3) { TN_UM.set(u, { x: u.pos.x, z: u.pos.z, t: rt.t }); continue; }
              if (rt.t - m.t >= 15) { for (const v of g.units) TN_UM.delete(v); g._tanoMvSt = null; g._tanoParkAt = { x: c.x, z: c.z }; break; }
            }
          }
          // 12/24 20:00 UTC クラウド 田野の持ち主（act bot --mobile 1901-3 の658秒 ★『滝川の後備え 12 一』の軽い足軽一人 (-97,27) が move・行き先(-78,12) で二十秒速0・遠止-）：
          //   本人から六十m 内（画面の内）は上の um の外で、構えさせても四十五m 内では外れる → 六十m 内の軽い兵が十二秒二m も進まず誰も打ち合っていなければ、
          //   二・五秒だけ組頭（無ければ組の真ん中）へ寄せ先を替えて歩かせる（K713 の寄せ先 _fbWant を使う・置き直しはしない・?k1224nu=0 で前）
          if (!g._tanoParkAt && !K1224NU_OFF && (rt.t || 0) > 60 && !g.units.some((u) => u.alive && u.atk)) {
            const at = rt.army.time, ld = g.leader && g.leader.alive && !g.leader.gone ? g.leader.pos : c;
            for (const u of g.units) {
              if (!u.alive || u.gone || u.downed || u.fleeing || u.mounted || !(u.qualityAbstract || u.farSim) || Math.hypot(u.pos.x - P0.x, u.pos.z - P0.z) > 60 || u._fbFar > at) { TN_NU.delete(u); continue; }
              const m = TN_NU.get(u);
              if (!m || Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 2) { TN_NU.set(u, { x: u.pos.x, z: u.pos.z, t: rt.t }); continue; }
              const dl = Math.hypot(ld.x - u.pos.x, ld.z - u.pos.z);
              if (rt.t - m.t >= 12 && (dl > 3 || !K1224NW_OFF)) {
                TN_NU.delete(u);
                const w = TN_NUW.get(u) || (TN_NUW.set(u, { x: 0, z: 0 }), TN_NUW.get(u)), Wd = rt.world;
                // 12/24 20:30・22:40 UTC：組頭の向きが斜面（歩けない所）や塀の向こう、または組頭が三m 内（組頭も同じ所で止まる・act bot 2040 の323秒『12 一』(-97,27)）なら、
                //   組の行き先・組の真ん中の向きを順に試し、歩ける所で塀の手前の点だけを使う（act bot 2020-2 の460秒『10 二』(-168,30) 南の斜面・?k1224nw=0 で前）
                let ok = false;
                for (const q of [ld, g.dest, c]) {
                  if (!q || !(q.x === q.x)) continue;
                  const dq = Math.hypot(q.x - u.pos.x, q.z - u.pos.z); if (dq <= 3) continue;
                  const k = Math.min(1, 6 / dq), x = u.pos.x + (q.x - u.pos.x) * k, z = u.pos.z + (q.z - u.pos.z) * k;
                  if (K1224NW_OFF || ((!Wd || !Wd.walkable || Wd.walkable(x, z) !== false) && !(rt.army.wallBetween && rt.army.wallBetween(u.pos, -1, { x, z })))) { w.x = x; w.z = z; ok = true; break; }
                  if (K1224NW_OFF) break;
                }
                if (ok) { u._fbWant = w; u._fbFace = Math.atan2(w.x - u.pos.x, w.z - u.pos.z); u._fbFar = at + 2.5; }
              }
            }
          }
        }
        // 12/19 08:30 UTC クラウド 田野の持ち主（act bot --mobile 0819-2 の733秒 ★★『滝川の後備え 14 二』二十四人 attack・重なり56組・0825-3 の799秒 ★★ 同じ組 move・重なり8組
        //   ＝本人から二百m 余り後ろ (-177,-33) の省いた考えの組。四十m 内の何かの敵・十秒の待ちで上の二つの手の外）→ 六十m より遠い味方の後備えが attack か move で、誰も打ち合っておらず、
        //   兵の半分より多い組が〇・六m 内に重なったまま六秒三m も動かなければ、その場で構えさせて保つ（?k1219as=0 で前）
        if (g && !g._tanoParkAt && !K1219AS_OFF && g.team === 0 && (g.order === 'attack' || g.order === 'move') && !g.routed && g.count && typeof g.name === 'string' && g.name.includes('後備え') && !g.isPlayerSquad) {
          const c = g.center();
          // 12/25 02:00 UTC クラウド 田野の持ち主（act bot --mobile 2329-3 の362秒 ★★『滝川の後備え 12 一』十三人 attack・行き先10m・重なり22組・(-102,34)・省いた考え10・散らし四秒前）：
          //   本人から四十五〜六十m の重なった後備えは、構えさせ（六十m から）にも上の hold 直し（三秒ごとの散らしで真ん中が揺れ数えがやり直し）にも掛からなかった
          //   → 重なりを見て構えさせるのは四十五m から（近づいて外すのと同じ物差し・?k1225as=0 で前）
          if (Math.hypot(c.x - P0.x, c.z - P0.z) > (K1225AS_OFF ? 60 : 46) && !g.units.some((u) => u.alive && u.atk)) {
            const al = []; for (const u of g.units) if (u.alive && !u.gone && !u.downed && !u.mounted) al.push(u);
            let pr = 0; for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) { const dx = al[i].pos.x - al[j].pos.x, dz = al[i].pos.z - al[j].pos.z; if (dx * dx + dz * dz < 0.36) pr++; }
            const s = g._tanoAsSt;
            // 12/24 20:55 UTC クラウド 田野の持ち主（act bot --mobile 2012-3 の532秒 ★★『滝川の後備え 14 一』十四人 attack・行き先無 (-175,-26)・重なり10組×3・散らし四秒前）：
            //   三秒ごとの散らしで重なりが一瞬解けるたびに六秒の数えが初めに戻り、散らしの後にまた一点へ寄るのを繰り返して構えさせに届かなかった
            //   → 重なりが解けても四秒の内にまた重なり、真ん中が三m も動いていなければ数えを続ける（?k1224ao=0 で前）
            const ov = al.length >= 5 && pr * 2 > al.length;
            if (!ov) { if (K1224AO_OFF || !s || rt.t - (s.ov ?? s.t) > 4 || Math.hypot(c.x - s.x, c.z - s.z) > 3) g._tanoAsSt = null; }
            else if (!s || Math.hypot(c.x - s.x, c.z - s.z) > 3) g._tanoAsSt = { x: c.x, z: c.z, t: rt.t, ov: rt.t };
            else if (rt.t - s.t >= 6) { g._tanoAsSt = null; g._tanoParkAt = { x: c.x, z: c.z }; }
            else s.ov = rt.t;
          }
        }
        // 12/25 03:40 UTC クラウド 田野の持ち主（act bot --mobile 0156-2 の447秒 ★2回：組頭の居ない敵の『川向こうの鉄砲組』の残り二人が (-27,-21) で
        //   move・行き先(-60,3) 四十m 先を前に〇・一m に重なって二十秒速0・遠止-・考-120）：上の nu は味方の後備えだけで、敵の残りの兵は省いた考えのまま
        //   → 敵の move の組の軽い兵が十二秒二m も進まず誰も打ち合っていなければ、二・五秒だけ行き先の向き（塞がれていれば斜め・横の順）の六m 先へ寄せ先を替える
        //   （K713 の寄せ先 _fbWant・置き直しはしない・数も強さも変えない・?k1225en=0 で前）
        if (g && !K1225EN_OFF && g.team === 1 && g.order === 'move' && !g.routed && g.count && g.dest && (rt.t || 0) > 60 && !g.units.some((u) => u.alive && u.atk)) {
          const at = rt.army.time, Wd = rt.world;
          for (const u of g.units) {
            // 12/25 08:50 UTC クラウド 田野の持ち主（04:25 の枝 claude/tano-cs-1225 の続き・0156-2 の447秒『川向こうの鉄砲組』の足軽が (-27,-21) で〇・一m に重なり二十秒速0）：
            //   考えの省かれていない徒の兵も、本人から四十m より遠く画面の外なら同じ数えに入れ、近い寄せ先（_fbStep）で歩かせ、一m 内に重なった同じ組の兵が居れば二m 横へずらす。
            //   枝の見張りは一秒ごとに全兵を回して測りの四十秒で一コマ95% が一割重くなった → この組ごとの半秒の見回り（move の敵の組だけ・六十秒過ぎ）に載せる（?k1225cs=0 で前）
            const full = !(u.qualityAbstract || u.farSim);
            if (!u.alive || u.gone || u.downed || u.fleeing || u.mounted || (full && (K1225CS_OFF || u.offscreen === false || Math.hypot(u.pos.x - P0.x, u.pos.z - P0.z) <= 40 || u._fbStep > at)) || (!full && u._fbFar > at)) { TN_EN.delete(u); continue; }
            const m = TN_EN.get(u);
            if (!m || Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 2) { TN_EN.set(u, { x: u.pos.x, z: u.pos.z, t: rt.t }); continue; }
            if (rt.t - m.t < 12) continue;
            TN_EN.delete(u);
            const dq = Math.hypot(g.dest.x - u.pos.x, g.dest.z - u.pos.z); if (dq <= 3) continue;
            const d0 = Math.atan2(g.dest.x - u.pos.x, g.dest.z - u.pos.z), r = Math.min(6, dq);
            for (const da of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8]) {
              const x = u.pos.x + Math.sin(d0 + da) * r, z = u.pos.z + Math.cos(d0 + da) * r;
              if ((Wd?.walkable && Wd.walkable(x, z) === false) || (Wd?.waterDepthAt?.(x, z) || 0) > 0.3 || (rt.army.wallBetween && rt.army.wallBetween(u.pos, -1, { x, z }))) continue;
              const w = TN_ENW.get(u) || (TN_ENW.set(u, { x: 0, z: 0 }), TN_ENW.get(u)); w.x = x; w.z = z;
              if (full) {
                const o = g.units.find((v) => v !== u && v.alive && !v.gone && Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z) < 1);
                if (o) { const sx = Math.cos(d0 + da), sz = -Math.sin(d0 + da), sd = ((u.pos.x - o.pos.x) * sx + (u.pos.z - o.pos.z) * sz) < 0 ? -2 : 2, ox = w.x + sx * sd, oz = w.z + sz * sd;
                  if (!(Wd?.walkable && Wd.walkable(ox, oz) === false) && !((Wd?.waterDepthAt?.(ox, oz) || 0) > 0.3)) { w.x = ox; w.z = oz; } }
                u._fbWant = w; u._fbSpd = 1.8; u._fbFace = Math.atan2(w.x - u.pos.x, w.z - u.pos.z); u._fbStep = at + 2.5; break;
              }
              u._fbWant = w; u._fbFace = Math.atan2(x - u.pos.x, z - u.pos.z); u._fbFar = at + 2.5; break;
            }
          }
        }
        const a = g && g._tanoParkAt; if (!a) continue;
        if (g.routed || !g.count || Math.hypot(a.x - P0.x, a.z - P0.z) < 45 || g.units.some((u) => u.alive && u.atk)) { g._tanoParkAt = null; if (g._tanoAi) { g.ai = true; g._tanoAi = false; } continue; }
        // 12/19 14:55 UTC クラウド 田野の持ち主（act bot --mobile 1436-3 の703秒 ★★『滝川の後備え 14 一』二十四人 attack・重なり28組・1430-2 の764秒 同じ組 hold 重なり8組）：
        //   描かずの見張りで、構えさせた（_tanoParkAt）後備えが四十秒に千三百回余り attack に戻っていた＝大将の頭の隊（g.ai）は共通の ai.js が毎コマ order を attack に戻すため、
        //   ここで hold にしても次のコマで attack になり、遠くの省いた考えの兵が持ち場の無いまま一点に寄った → 構えさせている間だけ大将の頭を外し、近づいて外す時に戻す（?k1219ai=0 で前）
        if (g.ai === true && !K1219AI_OFF) { g._tanoAi = true; g.ai = false; }
        if (g.order !== 'hold') { g.order = 'hold'; g.anchor = { x: a.x, z: a.z }; g.dest = null; g.path = null; g.onArrive = null; g._fjWoke = false; g.stay = false; }
      } }
    // 11/28 10:55 クラウド 田野の持ち主（act bot 1039-3 の116秒 ★★2回）：『滝川の後備え 16 二』七人が (-96,-31) で hold のまま一点に重なった。
    //   遠い兵は省いた考え（army_quality）で代表が持ち場に着いていると他の者は動かないので、重なったまま残る。本人から四十五m より遠い
    //   hold の後備えで、画面の外の兵が隣と〇・六m 内に重なっていたら、その兵を自分の持ち場（並びの席）へ置き直す（三秒ごと・人数は変えない）。
    { const F = rt.flags, P0 = rt.player?.u?.pos, W = rt.world;
      // 12/19 14:45 UTC クラウド 田野の持ち主（act bot --mobile 1430-2 の764秒 ★★『滝川の後備え 14 一』九人 hold・重なり8組・(-174,-27)・段 end・省いた考え9）：
      //   任務達成（725秒）の後は rt.over でこの散らしが止まり、共通の散らし（一秒前）だけでは省いた考えの兵が重なったまま残った→ 終わった後も三秒ごとに散らす（?k1219ov=0 で前）
      if (P0 && (!rt.over || !K1219OV_OFF) && (F.tanoRearSpreadT = (F.tanoRearSpreadT || 0) - dt) <= 0) {
        F.tanoRearSpreadT = 3;
        for (const g of rt.army.groups) {
          // 12/19 16:50 UTC クラウド 田野の持ち主（act bot --mobile 1627-3 の753秒 ★★『滝川の後備え 14 二』六人 move・行き先7m・重なり4組・(-174,-32)・省いた考え5・散らし九秒前）：
          //   本人から二百m 余り後ろで move のまま重なった組は、この散らし（hold と attack だけ）の外だった → 六十m より遠い味方の後備えは move でも散らす（画面の外の兵だけ・?k1219sm=0 で前）
          const farMv = !K1219SM_OFF && g && g.order === 'move' && g.team === 0 && typeof g.name === 'string' && g.name.includes('後備え') && !g.isPlayerSquad && g.count && (() => { const c0 = g.center(); return Math.hypot(c0.x - P0.x, c0.z - P0.z) > 60; })();
          if (!g || (g.order !== 'hold' && !farMv && !(g.order === 'attack' && g.team === 0 && g.name?.includes('後備え'))) || g.routed || !g.count || typeof g.name !== 'string' || !g.slotPos || !(g._tanoWallHold || (g.team === 0 && g.name.includes('後備え')))) continue;   // 遠い後備えは攻撃中でも、接敵していない重なりを散らす
          const c = g.center();
          // 12/24 20:20 UTC クラウド 田野の持ち主（act bot --mobile 1957-2 の724秒 ★★『滝川の後備え 14 二』十五人 move・行き先無 (-177,-33) 重なり13組・散らし一秒前）：
          //   結末の後は構えさせ（_tanoParkAt）が止まり、行き先の無い move の組は散らしても同じ持ち場へ歩き戻って重なる → 終わった後の遠い move の組は、
          //   行き先が無ければその場で構えさせる（大将の頭も外す・?k1224oh=0 で前）
          if (farMv && rt.over && !K1224OH_OFF && !g.dest) { g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.path = null; g.onArrive = null; g.stay = false; if (g.ai === true) { g._tanoAi = true; g.ai = false; } }
          // 12/12 13:00 UTC クラウド 田野の持ち主（act bot 1246 の35秒 ★★：『滝川の後備え 16 二』五人が本人の四十m 後ろ (-97,-23) で hold のまま重なった＝四十五m の内で散らしの外）：
          //   置き直すのは画面の外の兵だけ（下の us）なので、味方の後備えは三十m から散らす（?k1212rs=0 で前）
          if (Math.hypot(c.x - P0.x, c.z - P0.z) < (g._tanoWallHold ? 25 : K1212RS_OFF ? 45 : 30)) continue;   // 構えさせた敵の組は二十五m から散らす（画面の外の兵だけ・act bot 1531 の618秒）
          const us = g.units.filter((u) => u.alive && !u.gone && !u.atk && !u.downed && !u.isPlayer && (u.offscreen !== false || u.qualityAbstract || u.farSim) && !(u.target?.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 10)));
          const taken = [];   // 11/28 18:45 クラウド 田野の持ち主（act bot 1839 の784秒 ★★）：『滝川の後備え 12 一』が (-98,23) で散らしの後も重なった＝二人の席が同じ所か、もう席に居て動かなかった → 席が他の者の席・兵と〇・六m 内なら列に置き直す
          for (let i = 0; i < us.length; i++) {
            const u = us[i];
            if (!g.units.some((o) => o !== u && o.alive && !o.gone && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 0.6)) continue;
            let s = g.slotPos(u.slot, g.initial, { x: 0, z: 0 });
            //   11/28 14:50 クラウド 田野の持ち主（act bot 1429-2 の56秒 oi ★★）：『滝川の後備え 6 二』七人が谷道 (-176,-16) で hold のまま重なり、
            //   並びの席が谷の斜面（歩けない所）に落ちて置き直しが効かなかった。席が歩けない時は、谷道に沿って（x の向き）一・二m 間の縦の列に置く
            const sBad = !s || (W.walkable && W.walkable(s.x, s.z, W.heightAt(s.x, s.z)) === false)
              || taken.some((t) => Math.hypot(t.x - s.x, t.z - s.z) < 0.6) || us.some((o, j) => j !== i && Math.hypot(o.pos.x - s.x, o.pos.z - s.z) < 0.6);
            if (sBad) {
              s = null;
              for (let k = 0; k < 8 && !s; k++) {
                const off = (i + 1) * 1.2 * (k % 2 ? -1 : 1) + (k >> 1) * 0.6 * (i % 2 ? -1 : 1), qx = c.x + off, qz = c.z + ((k >> 1) % 2 ? 0.7 : -0.7) * (i % 3 - 1);
                if ((!W.walkable || W.walkable(qx, qz, W.heightAt(qx, qz)) !== false) && !taken.some((t) => Math.hypot(t.x - qx, t.z - qz) < 0.6) && !us.some((o) => Math.hypot(o.pos.x - qx, o.pos.z - qz) < 0.6)) s = { x: qx, z: qz };
              }
            }
            if (s && Math.hypot(s.x - u.pos.x, s.z - u.pos.z) < 0.6) s = null;
            //   一度に四m まで（act bot 1053 の448秒：十二m 一息に置いて「兵が一息で飛んだ」★）。遠い席へは三秒ごとに少しずつ
            const dd = s ? Math.hypot(s.x - u.pos.x, s.z - u.pos.z) : 0, k = dd ? Math.min(1, 4 / dd) : 0;
            let tx = s ? u.pos.x + (s.x - u.pos.x) * k : u.pos.x, tz = s ? u.pos.z + (s.z - u.pos.z) * k : u.pos.z, h = W.heightAt(tx, tz);
            // 同じ場所から遠い席へ向かうと、四歩で切った途中の座標が再び重なる。
            // 実際の移動先も調べ、塞がっていれば足元の空きを探す。
            if (!s || (W.walkable && W.walkable(tx, tz, h) === false) || g.units.some((o) => o !== u && o.alive && !o.gone && Math.hypot(o.pos.x - tx, o.pos.z - tz) < 0.6)) {
              let found = false;
              for (let n = 0; n < 24 && !found; n++) {
                const a = (n % 8) * Math.PI / 4, r = 1.2 * (1 + Math.floor(n / 8)), x = u.pos.x + Math.cos(a) * r, z = u.pos.z + Math.sin(a) * r, y = W.heightAt(x, z);
                if ((!W.walkable || W.walkable(x, z, y) !== false) && localClear(rt.army, u.pos, { x, z }) && !g.units.some((o) => o !== u && o.alive && !o.gone && Math.hypot(o.pos.x - x, o.pos.z - z) < 0.6)) { tx = x; tz = z; h = y; found = true; }
              }
              if (!found) continue;
            }
            taken.push({ x: tx, z: tz });
            u.pos.x = tx; u.pos.z = tz; u.pos.y = h; u._cpx = undefined; u.warpedOnce = true; u.moveTo = null; u.aiT = 0;
            if (u.mesh) u.mesh.position.copy(u.pos);
          }
        }
      } }
    // 11/28 19:00 クラウド 田野の持ち主（act bot 1846 の769秒 ★★）：続きの段の『寺の者』五人が (102,45) で attack のまま行き先の四m 手前に重なって止まった
    //   （席の無い寄せ手の組で、上の後備えの散らしに入らない）→ 続きの段の間とその後、敵の寄せ手の画面の外の兵が隣と〇・六m 内に重なり斬り合っていなければ、
    //   隣から離れる向きへ一m 置き直す（三秒ごと・歩ける足場・塀を越えない・人数は変えない）
    { const F = rt.flags, W = rt.world;
      if ((F.k652m === 'on' || F.k652m === 'done') && !rt.over && (F.tanoFoeSpreadT = (F.tanoFoeSpreadT || 0) - dt) <= 0) {
        F.tanoFoeSpreadT = 3;
        for (const g of rt.army.groups) {
          if (!g || g.team === 0 || g.order !== 'attack' || g.routed || !g.count || !g.units) continue;
          const us = g.units.filter((u) => u.alive && !u.gone && !u.atk && !u.downed && !u.fleeing && !u.climb && u.offscreen !== false);
          for (let i = 0; i < us.length; i++) {
            const u = us[i], o = us.find((v, j) => j !== i && Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z) < 0.6);
            if (!o) continue;
            const a0 = (Math.hypot(u.pos.x - o.pos.x, u.pos.z - o.pos.z) > 0.05 ? Math.atan2(u.pos.x - o.pos.x, u.pos.z - o.pos.z) : i * 2.4);
            for (const da of [0, 1.2, -1.2, 2.4, -2.4, 3.14]) {
              const tx = u.pos.x + Math.sin(a0 + da), tz = u.pos.z + Math.cos(a0 + da), h = W.heightAt(tx, tz);
              if ((W.walkable && W.walkable(tx, tz, h) === false) || Math.abs(h - u.pos.y) > 1.2 || rt.army.wallBetween?.(u.pos, -1, { x: tx, y: h, z: tz })) continue;
              if (us.some((v) => v !== u && Math.hypot(v.pos.x - tx, v.pos.z - tz) < 0.6)) continue;
              u.pos.x = tx; u.pos.z = tz; u.pos.y = h; u._cpx = undefined; u.jamT = 0; u.jammed = false;
              if (u.mesh) u.mesh.position.copy(u.pos);
              break;
            }
          }
        }
      } }
    // 12/05 05:50 UTC クラウド 田野の持ち主（K582 歯ごたえ★の引き継ぎ：act bot 0527 三本とも無傷で42〜47人・本人へ届いた刃は受け流し8〜11回だけ。
    //   同時に打ち込む数を上げても変わらない＝寄せの兵が本人の間合いへ入って一太刀を振る前に討たれていた）
    //   → 続きの段で寄せて来る武田勢（最後の近習・殿）は土屋の衆と同じく死に物狂い：寄せの間合いを広げ（aggro 12）、一人の命を三割五分厚く（二の太刀まで生きる）。
    //   数・一太刀の重さ・同時に打ち込む数は変えない。組に一度だけ。
    { const F = rt.flags;
      if (F.k652m === 'on' && !rt.over && (F.tanoDespT = (F.tanoDespT || 0) - dt) <= 0) {
        F.tanoDespT = 1;
        for (const g of rt.army.groups) {
          if (!g || g.team === 0 || g._tanoDesp || g.routed || !g.units?.length || g === F.principals) continue;
          g._tanoDesp = true; g.aggro = Math.max(g.aggro || 0, 12);
          for (const u of g.units) if (u.alive && !u.name && u.type !== 'gun' && u.type !== 'bow' && u.hp > 0) { u.hp = Math.round(u.hp * 1.35); if (u.maxHp) u.maxHp = Math.round(u.maxHp * 1.35); }
        }
      }
      // 同じ流しの足跡（BOT_PROBE・本人の三m 内の敵を〇・二秒ごとに数え）：続きの段で本人の三m 内の敵の六割五分が味方を相手にしたまま、
      //   本人は横から只で斬れていた（本人へ振りかけた者は一割に満たない）。寄せの枠（playerPullMax）が埋まると、隣に来た本人にも向き直らない。
      //   → 続きの段の間、本人の二・八m 内で味方と斬り結んでいない（振りの最中でない）近接の敵は本人へ向き直る。打ち込む数は player_pressure の枠のまま。
      const me = rt.player?.u, A = rt.army;
      if (F.k652m === 'on' && me?.alive && !rt.over && !A.duel && (F.tanoTurnT = (F.tanoTurnT || 0) - dt) <= 0) {
        F.tanoTurnT = 0.25;
        A.forNear?.(me.pos.x, me.pos.z, 2.8, (o) => {
          if (!o.alive || o.team === me.team || o.isStruct || o.target === me || o.fleeing || o.group?.routed || o.name || o.type === 'busho' ||
              o.atk || o.swing || o.downed || o.woundOut || o.climb || o.perch || (!o.sidearm && (o.type === 'gun' || o.type === 'bow')) ||
              Math.abs(o.pos.y - me.pos.y) > 1.5 || A.wallBetween?.(o.pos, o.team, me.pos)) return;
          o.target = me; o.pullUntil = A.time + 2.5; o.watch = null; o.moveTo = null;
        });
      }
      // 12/05 05:45 同じ足跡：向き直った後も、本人の三m 内で本人を狙う敵のうち振りに入っているのは三割（四割が次の太刀の間 cd の最中）。
      //   死に物狂いの寄せ（_tanoDesp の組）は本人へ向かう間だけ次の太刀の間を六割早く詰める（一太刀の重さ・同時に打ち込む数は変えない）
      // 12/12 19:45 UTC クラウド 田野の持ち主（act bot 1904 の九本で三本が続きの段で倒れ〔失〕・侍の一太刀が命を二割ずつ削り四〜五太刀）：
      //   次の太刀を詰めるのは本人の命が半分より多い間だけ（半分を切れば並の間合い＝立て直す間を残す。数・一太刀の重さ・同時に打ち込む数は同じ）。?k1212tc=0 で前
      if (F.k652m === 'on' && me?.alive && !rt.over && !A.duel && (K1212TC_OFF || !me.maxHp || me.hp > me.maxHp * 0.5)) A.forNear?.(me.pos.x, me.pos.z, 3, (o) => {
        if (o.alive && o.target === me && o.cd > 0 && o.group?._tanoDesp && !o.fleeing) o.cd = Math.max(0, o.cd - dt * 0.6);
      });
    }
    // 11/28 クラウド 田野の持ち主（K582・act bot 0934 の360秒 ★★6回）：続きの段（橋の守り・山の逃げ手）で、先手の槍の足軽が (146,-18) から
    //   川向こうの敵（56m）へ attack のまま行き先 (100,-18) へ一歩も進めず二十秒止まった。続きの段の間だけ、先手と後ろの手の兵のうち
    //   本人から三十m より遠く画面の外・斬り合っていない者が八秒〇・五m も動かなければ、本人の二十m 後ろの歩ける所へ寄せる（四十五m では本人の四十m 内に残って効かなかった・act bot 0945）（谷道の迷い出しと同じ手・将は寄せない）。
    { const F = rt.flags, me = rt.player?.u;
      // 11/28 14:00 クラウド 田野の持ち主（act bot 1352 の626秒 ★）：続きの段の前の屋敷の段（tano）でも、先手の槍の足軽が (146,-18) で行き先 (100,-18) へ詰まって二十秒止まった
      //   → 屋敷の段でも味方（先手・後ろの手）にだけ同じ手を使う（敵の組は続きの段だけ）
      //   14:05 act bot 1358-2 の692秒：続きの段が済んだ後（k652m 'done'）も『川岸の秋山勢』が塀の向こう (138,36) で二十秒止まった → 'done' の後も敵の組まで同じ手
      const more = F.k652m === 'on' || F.k652m === 'done', lastPh = !more && F.dp?.cur?.s?.phase === 'tano';
      if ((more || lastPh) && me?.alive && !rt.over && (F.tanoMoreStuckT = (F.tanoMoreStuckT || 0) - dt) <= 0) {
        F.tanoMoreStuckT = 1;
        const W = rt.world, pp = me.pos;
        // 11/28 10:45 クラウド 田野の持ち主（act bot 1030-3 の456秒 ★★）：続きの段の後の寄せ『崖の上の組』六人も (101,45) で attack のまま
        //   行き先の六m 手前に重なって止まった（前の残りの (75,70) の『藪の武田勢』と同じ）→ 続きの段の敵の組の足軽にも同じ手（画面の外で八秒動かなければ本人の二十m 先へ）
        // 11/28 14:40 クラウド 田野の持ち主（act bot 1429 の275秒 tano ★）：屋敷の段で『新手の庭の近習』の侍が (-28,55) から行き先 (-10,-2) へ attack のまま二十秒止まった
        //   → 屋敷の段でも、新手（名に「新手」）の敵の組だけは同じ手に入れる（筋書きで立たせる屋敷の守りは今までどおり触らない）
        // 12/23 05:50 UTC クラウド 田野の持ち主（act bot --mobile 0459 の391秒 ★★：続きの段の『土屋の兵』が南の斜面 (68,28) で行き先 (70,-4)・(100,0) を前に二十秒速0）：
        //   120m 先に立てた寄せ（K712）は着くまで行軍（move・_k712Walk）で、attack だけを見るこの見張りから漏れていた → 続きの段の行軍の敵の組も同じ手に入れる（?k1223mv=0 で前）
        // 12/26 01:15 UTC クラウド 田野の持ち主（act bot --mobile 0053 の196秒 ★：屋敷の段で名の無い敵の侍（軽）が屋敷の北 (146,-18) から塀越しの行き先 (100,-19) へ attack・速0・本人から三十四m）：
        //   屋敷の段は守兵と新手の組だけを見ていた → 筋書きで立たせない（fixed でない）敵の attack の組も同じ見張りに入れる（画面の内は構えさせるだけ・人数は同じ・?k1226lp=0 で前）
        const foes = rt.army.groups.filter((g) => g && g.team !== 0 && (g.order === 'attack' || (more && g.order === 'hold' && g._tanoWallHold) || (more && !K1223MV_OFF && g.order === 'move' && g._k712Walk)) && !g.routed && g.count && (!lastPh || F.defenders.includes(g) || (typeof g.name === 'string' && g.name.includes('新手')) || (!K1226LP_OFF && !g.fixed)));
        // 村の兵も屋敷へ向かう途中で足場に詰まるため、先手と同じように歩ける道へ戻す。
        const village = rt.army.groups.find((g) => g?.team === 0 && g.name === '村の兵');
        const rear = rt.army.groups.filter((g) => g?.team === 0 && g.order === 'attack' && !g.routed && g.count && g.name?.includes('後備え'));
        // 12/24 18:50 UTC クラウド 田野の持ち主（act bot --mobile 1652 の307秒 ★『行き先があるのに20秒動かない兵』：名の無い味方の組の侍が屋敷の東 (137,20) で
        //   塀の向こうの行き先 (100,20) へ attack のまま速0・画面の外・近い味方十一m＝先手・川・村・後備えのどれでもなく、この見張りから漏れていた）
        //   → 名の無い味方の attack の組（本人の組は除く）も同じ手に入れる（画面の外で八秒動かなければ本人の二十m 後ろへ・?k1224an=0 で前）
        //   12/24 20:25 UTC：act bot --mobile 2012-2 の471秒 ★ 同じ所 (138,20)→(100,20) で名の無い味方の侍が move のまま速0（軽外）→ move の組も入れる（?k1224am=0 で前）
        const anon = K1224AN_OFF ? [] : rt.army.groups.filter((g) => g?.team === 0 && !g.name && (g.order === 'attack' || (!K1224AM_OFF && g.order === 'move')) && !g.routed && g.count && !g.isPlayerSquad && !g.units?.some((u) => u.isPlayer) && g !== F.front && g !== F.kawa);
        for (const g of [F.front, F.kawa, village, ...rear, ...foes, ...anon]) if (g && g.units) for (const u of g.units) {
          if (!u.alive || u.gone || u.fleeing || u.atk || u.downed || u.climb || u.isPlayer || (u.type === 'busho' && !(lastPh && F.defenders.includes(g)))) { u._tanoSt = null; continue; }
          // 11/28 13:50 クラウド 田野の持ち主（act bot 1328-3 の557秒 ★）：先手の槍の『平助』が画面の内 (87,9) で、塀の向こうの寺の者（20m）を見たまま
          //   行き先 (101,-4) へ詰まって二十秒止まった → 画面の内の味方の兵は寄せず、八秒動かなければ行き先へ一秒に一m ずつ歩かせる（歩ける足場・塀の無い向きだけ）
          // 後備えは遠い兵の簡略計算でも、一人だけ止まれば行き先へ歩かせる。
          // 12/25 03:55 UTC クラウド 田野の持ち主（act bot --mobile 0330-2 の788秒 ★：名の無い味方の侍が屋敷の東 (133,19) で塀の向こうの行き先 (100,19) へ attack のまま速0・軽外）：
          //   画面の外でも本人から三十m 内の兵は下の寄せ（本人の二十m 後ろ）の外で、止まりを数えていなかった → 名の無い味方の組の三十m 内の画面の外の兵も、
          //   画面の内と同じ一m ずつの歩かせ（塀の無い向き・塞がれていれば斜め・後ろ）に入れる（置き直しの跳びは無し・?k1225ac=0 で前）
          if (u.team === 0 && (u.offscreen === false || rear.includes(g) || (!K1225AC_OFF && anon.includes(g) && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 30))) {
            // 11/28 15:40 クラウド 田野の持ち主（act bot 1527 の367秒 ★★3回）：『滝川の後ろの手』が (128,17) で逃げる敵（6m）を的にしたまま行き先 (99,18) へ二十秒止まった
            //   → 的が逃げている・死んでいる時は的が無いのと同じに数える
            const st0 = u._tanoSt, mt = u.moveTo || (rear.includes(g) || (!K1225AC_OFF && anon.includes(g) && (u.qualityAbstract || u.farSim)) ? (u._farWant || (!K1223MV_OFF && g.order === 'attack' ? g.anchor : null)) : null), tg = u.target, tgLive = tg && tg.alive !== false && !tg.fleeing && !tg.gone && Math.hypot(tg.pos.x - u.pos.x, tg.pos.z - u.pos.z) < 10;
            // 12/23 06:10 UTC クラウド 田野の持ち主（act bot 0552 の425秒『行き先があるのに20秒動かない兵』：『滝川の後備え 12 一』の侍が南の斜面 (-95,27) で
            //   持ち場 (-60,4) を前に速0・軽い考えで moveTo も _farWant も無く、この一m 歩きに入らなかった）→ attack の後備えは持ち場を行き先にして歩かせる（?k1223mv=0 で前）
            // 遠い後備えは簡略判断で行き先が一瞬消えたり、列の中で小さく揺れる。
            // そのたびに止まりの時計を戻さず、実際に一・五m進むか接敵した時に戻す。
            const rearUnit = rear.includes(g);
            if (tgLive || !st0 || Math.hypot(u.pos.x - st0.x, u.pos.z - st0.z) > (rearUnit ? 1.5 : 0.5)) { u._tanoSt = { x: u.pos.x, z: u.pos.z, t: rt.t }; continue; }
            if (!mt || rt.t - st0.t < 8) continue;
            const dm = Math.hypot(mt.x - u.pos.x, mt.z - u.pos.z);
            if (dm < 1.6) continue;
            // 11/28 18:05 クラウド 田野の持ち主（K582・act bot 1745 の660秒 ★★3回）：『滝川の後ろの手』二人が柵の南の際 (133,17) で行き先 (101,17) へ二十秒止まった
            //   （真っ直ぐの一m 先が柵の杭・歩けない岸で、下の判定で毎秒飛ばされていた）→ 真っ直ぐが塞がれていれば、斜め（四十五度・九十度）の一m を試す
            let tx = u.pos.x + (mt.x - u.pos.x) / dm, tz = u.pos.z + (mt.z - u.pos.z) / dm, h = W.heightAt(tx, tz);
            const stepBad = (x, z, y) => (W.walkable && W.walkable(x, z, y) === false) || Math.abs(y - u.pos.y) > 1.2 || rt.army.wallBetween?.(u.pos, -1, { x, y, z });
            if (stepBad(tx, tz, h)) {
              const a0 = Math.atan2(mt.x - u.pos.x, mt.z - u.pos.z);
              // 12/05 04:00 UTC クラウド 田野の持ち主（act bot 0336-2 の318秒 ★2回）：同じ (133,17) で二人が行き先 (100,17)・(145,-5) へ二十秒止まった（前と横の一m が柵の杭と岸で塞がれた隅）
              //   → 十四秒止まったままなら、後ろ斜め・真後ろの一m も試して隅から出す（出た所から普段の道筋に戻る）
              for (const da of rt.t - st0.t >= 14 ? [0.8, -0.8, 1.57, -1.57, 2.36, -2.36, 3.14] : [0.8, -0.8, 1.57, -1.57]) {
                const qx = u.pos.x + Math.sin(a0 + da), qz = u.pos.z + Math.cos(a0 + da), qh = W.heightAt(qx, qz);
                if (!stepBad(qx, qz, qh)) { tx = qx; tz = qz; h = qh; break; }
              }
            }
            if (W.walkable && W.walkable(tx, tz, h) === false) continue;
            // 11/28 14:50 クラウド 田野の持ち主（act bot 1436 の699秒 ★2回）：『滝川の後ろの手』が (130,17) で塀の向こうの行き先 (120,2) へ attack のまま二十秒止まった
            //   → 画面の内の味方が塀に阻まれて八秒動かなければ、その組をその場で槍に構えさせる（柵の内で口を押さえる・敵の組と同じ手・人数は変えない）
            if (rt.army.wallBetween?.(u.pos, -1, { x: mt.x, y: h, z: mt.z }) && g.order === 'attack' && g === F.kawa && !g.isPlayerSquad) {
              const c = g.center(); g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.onArrive = null; g.formation = 'yari'; g._tanoWallHold = true; continue;
            }
            if (Math.abs(h - u.pos.y) > 1.2 || rt.army.wallBetween?.(u.pos, -1, { x: tx, y: h, z: tz })) continue;
            u.pos.x = tx; u.pos.z = tz; u.pos.y = h; u._cpx = undefined; u.jamT = 0; u.jammed = false;
            if (u.mesh) u.mesh.position.copy(u.pos);
            st0.x = tx; st0.z = tz;   // 一m 歩いた所から測り直す（止まったままなら次の一秒もまた一m）
            continue;
          }
          const d = Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z), st = u._tanoSt;
          // 11/28 11:10 クラウド 田野の持ち主（act bot 1102-3 の580秒 ★★3回）：『秋山の槍組』『川岸の秋山勢』が本人 (100,31) と柵を挟んだ (114,31)・(141,32) で
          //   二十秒止まった（間に塀・二十四m）→ 敵の兵で本人との間に塀があれば、三十m 内でも十二m より遠ければ同じ手で本人の側へ
          const walled = u.team !== 0 && d > 12 && rt.army.wallBetween?.(pp, -1, u.pos);
          // 11/28 15:40 クラウド 田野の持ち主（act bot 1527 の367秒 ★★）：『土屋の旗本』が画面の内 (120,28)・本人から三十m 内で、近い味方との間の塀に阻まれ行き先 (100,28) へ二十秒止まった
          //   → 画面の内の敵の兵は、本人と斬り合う間合い（十m）より外で的が無ければ、三十m 内でも止まりを数える（下で組を槍に構えさせる）
          // 遠くの的を持つだけでは斬り合えない。近くの的と戦っている兵はそのままにする。
          const targetNear = u.target?.pos && u.target.alive !== false && !u.target.fleeing && !u.target.gone && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 10;
          // 12/25 23:10 UTC クラウド 田野の持ち主（act bot --mobile 2145-2 の176秒 ★『崖の弓衆』の軽い足軽が (-3,17) で attack・行き先(20,1)・近い敵十八m・速0・考-5.5）：
          //   軽い考えの兵は moveTo を持たず、三十m 内では止まりを数えていなかった → 軽い兵は組の行き先（_farWant・dest）があれば同じく数える（画面の内は組を構えさせるだけ・消さない・?k1225la=0 で前）
          const lightWant = !K1225LA_OFF && !u.moveTo && (u.qualityAbstract || u.farSim) && (u._farWant || g.dest);
          const nearIdle = u.team !== 0 && d > 10 && (u.moveTo || lightWant) && !targetNear;
          if ((d < 30 && !walled && !nearIdle) || !st || Math.hypot(u.pos.x - st.x, u.pos.z - st.z) > 0.5) { u._tanoSt = { x: u.pos.x, z: u.pos.z, t: rt.t }; continue; }
          if (rt.t - st.t < 8) continue;
          u._tanoSt = null;
          // 11/28 11:45 クラウド 田野の持ち主（act bot 1133 の655秒 ★★4回）：『川岸の秋山勢』が (134〜139,35) で塀の向こうの行き先 (100,35) へ attack のまま
          //   二十秒止まった（画面の内なので上の寄せは効かない）。画面の内の敵の兵が塀に阻まれて八秒動かなければ、その組をその場で槍に構えさせる（柵を盾に待つ・人数は変えない）
          if (u.offscreen === false) {
            // 11/28 12:35 クラウド 田野の持ち主（act bot 1230 の606秒 ★2回）：『川岸の秋山勢』(138,32) は本人とでなく近い敵（滝川の後ろの手・38m）との間に塀があり、
            //   上の判定に入らず二十秒止まった → 画面の内で八秒動かない attack の敵の兵は、塀の向きによらずその組を構えさせる
            if (u.team !== 0 && g.order === 'attack') { const c = g.center(); g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.onArrive = null; g.formation = 'yari'; g._tanoWallHold = true; }
            continue;
          }
          const ax = (u.pos.x - pp.x) / d, az = (u.pos.z - pp.z) / d;
          // 11/28 23:50 クラウド 田野の持ち主（act bot 2336-3 の283秒 ★★4回）：『藪の武田勢』が (133,38) で本人と塀を挟み、本人から敵へ向かう線の上の三つの所が
          //   みな塀の向こう・歩けない所で寄せられず二十秒止まった → 線の上が駄目なら、本人の周り（左右・斜め・後ろ）の同じ距離を試す
          const tries = [];
          for (const da of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, 3.14]) for (const r of walled ? [10, 14, 8] : [20, 14, 24]) tries.push([r, da]);
          for (const [r, da] of tries) {
            if (r > d - 4) continue;
            const ca = Math.cos(da), sa = Math.sin(da), bx = ax * ca - az * sa, bz = ax * sa + az * ca;
            const tx = pp.x + bx * r, tz = pp.z + bz * r, h = W.heightAt(tx, tz);
            if (W.walkable && W.walkable(tx, tz, h) === false) continue;
            if (Math.abs(h - W.heightAt(pp.x, pp.z)) > 4 || rt.army.wallBetween?.({ x: pp.x, y: pp.y, z: pp.z }, -1, { x: tx, y: h, z: tz })) continue;
            u.pos.x = tx; u.pos.z = tz; u.pos.y = h; u._cpx = undefined; u.warpedOnce = true;
            u.target = null; u.moveTo = null; u._slopeX = u._slopeZ = 0; u._slopeSide = 0; u.aiT = 0;
            if (u.mesh) u.mesh.position.copy(u.pos);
            break;
          }
        }
      } }
    // 11/18 cloud-05（質を一段：200秒・画質高の写真で本人が谷道を一騎で行き、味方四千の気配が無い）：本人が先手・後詰の
    //   どちらからも三十五歩より離れたら、後詰の列（滝川の後ろの手）を本人の六歩後ろの道へ寄せる（四秒ごと・寄せ手の数と強さは変えない）
    { const F = rt.flags, me = rt.player?.u;
      if (me?.alive && !rt.over && F.kawa?.count && !F.kawa.routed && (F.tanoNearT = (F.tanoNearT || 0) - dt) <= 0) {
        F.tanoNearT = 4;
        const far = (g) => !g?.count || g.routed || Math.hypot(g.anchor.x - me.pos.x, g.anchor.z - me.pos.z) > 35;
        // 11/18 クラウド（田野の持ち主・08:45）：本人が手当てに後ろへ退いた時も呼んでいたので、四十人の列が狭い谷道で向きを返して
        //   一所に重なって止まった（act bot 71秒 oi・(-104,-1)・重なり51組）。本人が後詰より前へ出た時だけ、前へ寄せる。
        //   先手より後ろにいる時（手当て・遅れ）も呼ばない（71秒 oi の (-105,-1) の重なりがまだ三回に一回出た）。本人が先手を追い越した時だけ。
        const ahead = !F.front?.count || F.front.routed || me.pos.x > F.front.anchor.x;
        if (ahead && far(F.front) && far(F.kawa) && me.pos.x - 6 > F.kawa.anchor.x + 4) roadOrder(F.kawa, me.pos.x - 6, me.pos.z, 'column');
      } }
    // 11/18 クラウド（田野の持ち主 16:10）：act bot 76〜81秒 oi「滝川の後ろの手 40人が (-105,-1) で重なって止まる・号令 hold・行き先無」がまだ出る
    //   （描かずの照らし：要は -82 なのに列の後ろ半分が -103 に四十秒残る。道の脇の小山田の四人を退けても出た＝小山田ではない）。
    //   持ち場（hold）で列の真ん中が要より十二歩以上後ろに八秒残ったら、今いる所から要まで道を歩き直させる（四秒ごとに調べる・人数と行き先は変えない）。
    { const F = rt.flags, g = F.kawa;
      if (g?.count && !g.routed && !rt.over && (F.kawaLagT = (F.kawaLagT || 0) - dt) <= 0) {
        F.kawaLagT = 4;
        let n = 0, cx = 0, cz = 0;
        for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && !u.target) { cx += u.pos.x; cz += u.pos.z; n++; }
        const lag = g.order === 'hold' && !g.path && n >= 5 && Math.abs(cx / n - g.anchor.x) > 12;
        F.kawaLag = lag ? (F.kawaLag || 0) + 4 : 0;
        if (F.kawaLag >= 8) {
          F.kawaLag = 0;
          const to = { x: g.anchor.x, z: g.anchor.z }, form = g.formation === 'column' ? 'column' : 'yari';
          g.anchor.x = cx / n; g.anchor.z = cz / n;
          roadOrder(g, to.x, to.z, form);
        }
      } }
    // 11/18 クラウド（田野の持ち主 17:40）：act bot 151秒 oi「滝川の後ろの手 40人が (-103,-2) で重なって止まる・号令 path・行き先4m・qualityAbstract34」。
    //   道行きの間に考えを間引かれた兵は谷道の同じ一点を行き先にして重なった。半歩内に味方が重なる間引かれた兵だけ、自分の列の持ち場へ
    //   一秒に一歩まで寄せる（歩ける足場だけ・瞬間移動はしない・人数と行き先は変えない）。
    { const F = rt.flags;
      if (!rt.over && (F.kawaSpreadT = (F.kawaSpreadT || 0) - dt) <= 0) {
        F.kawaSpreadT = 1;
        const W = rt.army.world, probe = F._kawaProbe || (F._kawaProbe = { x: 0, z: 0 });
        for (const g of [F.kawa, F.front]) {
          if (!g?.count || g.routed || typeof g.slotPos !== 'function') continue;
          const al = g.units.filter((u) => u.alive && !u.gone && !u.fleeing && !u.downed);
          for (const u of al) {
            if (!(u.qualityAbstract || u.farSim)) continue;
            if (!al.some((v) => v !== u && Math.abs(v.pos.x - u.pos.x) < 0.5 && Math.abs(v.pos.z - u.pos.z) < 0.5)) continue;
            const s = g.slotPos(u.slot, g.initial, probe), dx = s.x - u.pos.x, dz = s.z - u.pos.z, dd = Math.hypot(dx, dz);
            if (dd < 0.6) continue;
            const k = Math.min(1, dd) / dd, nx = u.pos.x + dx * k, nz = u.pos.z + dz * k, ny = W.heightAt(nx, nz);
            if (!tanoBodyFoot(W, nx, nz) || Math.abs(ny - u.pos.y) > 1) continue;
            u.pos.x = nx; u.pos.z = nz; u.pos.y = ny;
          }
        }
      } }
    // 11/18 クラウド（田野の持ち主 16:40）：act bot 76秒「小山田信茂の組が持ち場で待つまま、二十五歩内の武田の兵を前に二十秒止まる」。
    //   殿の二の手が谷道を引き返して来た時、道の脇に控える小山田の供が彫像のように立っていた。組の真ん中から二十七歩内に武田の兵が来たら（物見が本人を追って戻る22秒ごろ）、供は構えて打ち合う
    //   （討たれ得る兵に戻す・一度だけ切り替える。小山田本人は討たれない・寄せ手の数と強さは変えない）。
    { const F = rt.flags, g = F.oyamada;
      if (g?.count && !g._tanoWake && !rt.over && (F.oyaT = (F.oyaT || 0) - dt) <= 0) {
        F.oyaT = 1;
        let n = 0, cx = 0, cz = 0;
        for (const u of g.units) if (u.alive && !u.gone) { cx += u.pos.x; cz += u.pos.z; n++; }
        if (n && rt.army.nearestEnemy({ pos: { x: cx / n, y: 0, z: cz / n }, team: 0 }, 27, (o) => !o.fleeing)) {
          g._tanoWake = true; g.aggro = 26;
          for (const u of g.units) if (u.alive && u.type !== 'busho') u.noTarget = false;
        }
      } }
    // 11/18 クラウド（田野の持ち主 17:10・⑥初めての目）：225秒の写真で本人が谷道に一人（味方 3,936人なのに周りに誰もいない）。
    //   先手の槍が2人・後ろの手が6人まで減り、本陣の後ろの「遠くの備」（本物二十三人ずつ）は百歩後ろで待ったままだった。
    //   先手と後ろの手が合わせて十二人を切ったら、一番近い遠くの備を一組ずつ谷道へ繰り出し、本人の十歩後ろへ付ける（六秒ごと・兵は増やさない）。
    { const F = rt.flags, me = rt.player?.u;
      if (F.started && !F.ending && !rt.over && me?.alive && (F.feedT = (F.feedT || 0) - dt) <= 0) {
        F.feedT = 6;
        const fed = F.fed || (F.fed = []);
        for (let i = fed.length - 1; i >= 0; i--) if (!fed[i].count || fed[i].routed) fed.splice(i, 1);
        const left = (F.front?.count || 0) + (F.kawa?.count || 0) + fed.reduce((a, g) => a + g.count, 0);
        if (left < 12) {
          let best = null, bd = 1e9;
          for (const g of rt.army.groups) if (g.team === 0 && g._far && g.count >= 6 && !g.routed && !fed.includes(g)) {
            const d = Math.hypot(g.anchor.x - me.pos.x, g.anchor.z - me.pos.z); if (d < bd) { bd = d; best = g; }
          }
          if (best) { best.stay = false; best._far = false; best.aggro = 12; best.frontlineMobilize = true; fed.push(best); }
        }
        for (const g of fed) if (g.order !== 'path' && Math.hypot(g.anchor.x - me.pos.x, g.anchor.z - me.pos.z) > 16) roadOrder(g, me.pos.x - 10, me.pos.z, 'yari');   // 歩いている間は道を引き直さない（通った角へ戻さない）
      } }
    const foam = TANO_FOAM.get(rt);
    if (foam) foam.opacity = 0.55 + 0.12 * Math.sin(rt.t * 2.3);
    // 11/3 bot（田野）：共通の小勢は横 34m から出るので、狭い谷では北の岩場（-31,-23）に出て二十秒動かなかった。
    //   出る前（兵を組み立てる前）の出る所だけを谷道の上へ寄せる。数と寄せ先は変えない。
    for (const g of rt.army.groups) if (g.clash && !g.tanoRoad) {
      g.tanoRoad = true;
      if (g.units.length || roadDistance(g.anchor.x, g.anchor.z) < 6) continue;
      const x = Math.max(ROAD[0][0], Math.min(ROAD[ROAD.length - 1][0], g.anchor.x));
      let z = ROAD[0][1];
      for (let i = 1; i < ROAD.length; i++) if (x <= ROAD[i][0]) { const [x0, z0] = ROAD[i - 1], [x1, z1] = ROAD[i]; z = z0 + (z1 - z0) * (x - x0) / (x1 - x0); break; }
      g.anchor.x = x; g.anchor.z = z + (g.anchor.z < z ? -2 : 2);
    }
    if (rt.flags.ending) return;
    // 12/12 クラウド 田野の持ち主（重さ）：全部の兵を数える勢いの比べは〇・二五秒ごと（組への noRout は毎コマ今まで通り）
    const AF = rt.flags; if (!(AF._tnAdvAt > rt.t)) { AF._tnAdvAt = rt.t + 0.25; AF._tnAdv = tanoAdvantage(rt); }
    const advantage = AF._tnAdv;
    for (const g of rt.army.groups) if (g.team === 0 && !g.civ && !g.routed) g.noRout = advantage;
    KIT.backTick(rt);
    if (rt.flags.started) this.flowTick(rt, dt);
    tanoPressPlayer(rt);
    tanoPressAim(rt);
    tanoNearAim(rt);
    // 11/18 クラウド（田野の持ち主）：馬のまま谷道へ入ると先手を追い越して前が空に見え、侍の太刀も馬が受けて本人の傷が0になった。
    //   日川の細い谷と四郎作の崖道は馬で斬り合えない。最初の敵（物見）の二十五m 手前まで来たら馬を降り、徒で当たる（馬はその場で待つ）。
    { const P = rt.player, C = rt.flags.dp?.cur;
      if (P?.mounted && !rt.flags.tanoOffHorse && C && C.s.phase === 'oi' && P.u.alive && !rt.over &&
          Math.hypot(C.at.x - P.u.pos.x, C.at.z - P.u.pos.z) < 25) {
        P.toggleMount(true);
        if (!P.mounted) { rt.flags.tanoOffHorse = true; P.autoMountAt = Infinity; rt.say('滝川の組頭', 'この谷は馬では斬り合えぬ。降りて徒で当たれ', 3); }
      } }
    // 三割まで減ってからでは、侍の次の一撃に間に合わない。傷の原因も伝える。
    const u = rt.player.u, hit = rt.player.lastHit;
    const cause = hit ? hit.ranged ? 1 : hit.back || hit.side ? 2 : hit.type === 'samurai' || hit.type === 'busho' ? 4 : 8 : 0;
    if (!rt.over && u.alive && u.hp < u.maxHp * 0.65 && hit && rt.t - hit.t < 2 &&
        !(rt.flags.guardHelpT > rt.t) && !((rt.flags.guardHelpMask || 0) & cause)) {
      rt.flags.guardHelpT = rt.t + 30;
      rt.flags.guardHelpMask = (rt.flags.guardHelpMask || 0) | cause;
      rt.bark(hit.ranged
        ? '矢玉だで。道の陰へ退きゃあ'
        : hit.back || hit.side
        ? '脇から来るで。敵を向いて味方へ退きゃあ'
        : hit.type === 'samurai' || hit.type === 'busho'
          ? '槍を受けたか。味方の後ろへ退きゃあ'
          : '深手だで。味方へ退きゃあ', true);
    }
  },
  onKill(rt, v, k) {
    if (v.isStruct || v.group?.civ || v.type === 'porter') return;
    if (v.team === 1) {
      // 遠景の小競り合いの兵を、田野の侍四十一人から引かない。
      if (!rt.flags.defenders?.includes(v.group)) return;
      // 11/18 クラウド（田野の持ち主）：天目山へ落ちる殿の二十人は四十一人の外。殿を討っても四十一人から引かない（崖道で「敵6人」なのに小宮山の衆が8人立っていた）。
      if (v.group !== rt.flags.oiG && v.group !== rt.flags.oiG2) rt.flags.ek++;
      const C = rt.flags.dp?.cur;
      if (C && rt.flags.dp.on && C.groups.includes(v.group) && (k?.isPlayer || k?.isSub)) C.playerKills = (C.playerKills || 0) + 1;
      if (C && rt.flags.dp.on) {
        C.foeAt = 0; rt.flags.flowScan = 0;
        this.flowTick(rt, 0);
      }
    } else rt.flags.ak++;
  },
  onRout(rt, g) {
    if (g.team !== 1 || rt.flags.routSaid) return;
    rt.flags.routSaid = true;
    rt.say('足軽', '谷道の旗へ続け。組を離れるな', 2.5);
  },
};
// 味方は数千という復元値。敵は信長公記の侍四十一人（非戦闘員は含めない）。
// 殿の二十人は四十一人の外なので、立っている殿の数を足す（殿を討てば減り、崩れて去れば消える）。
const tanoRearguard = (F) => { let n = 0; for (const g of [F.oiG, F.oiG2]) for (const u of g?.units || NO_FOES) if (u.alive && !u.gone && !u.dying) n++; return n; };
// 12/19 06:45 UTC クラウド 田野の持ち主（⑥ 480秒の写真：任務の札が『谷川の岸で槍を揃える秋山摂津守の組を崩せ』なのに右上の数が「敵 1人」。
//   四十一人から討ちを引き切った後の続きの段（近習・殿・秋山・土屋の兵ほか）と逆寄せの新手が数に入らず、目の前の二十人を 1人と出していた）
//   → 続きの段の間は、今の段の組と取って返す新手のうち立っている兵の数を下限にする（増えるのは段が替わった時だけ＝hud の foeNoRise）。?k1219fc=0 で前
const K1219FC_OFF = /[?&]k1219fc=0(&|$)/.test(globalThis.location?.search || '');
const tanoLiveCur = (rt) => {
  const F = rt.flags, C = F.dp?.on && F.k652m === 'on' ? F.dp.cur : null;
  const L = F._tanoLC || (F._tanoLC = { t: -1, n: 0 });
  if (rt.t - L.t < 0.25) return L.n;
  L.t = rt.t; let n = 0;
  const cnt = (g) => { for (const u of g?.units || NO_FOES) if (u.alive && !u.gone && !u.dying && !u.fleeing && !u.isStruct) n++; };
  if (C) for (const g of C.groups || NO_FOES) if (g && !g.routed) cnt(g);
  if (F.k652m === 'on' || F.ending) for (const g of rt.army?.groups || NO_FOES) if (g?.name === '取って返す新手' && g.team === 1 && !g.routed) cnt(g);
  return (L.n = n);
};
tano.force = (rt) => {
  const hist = Math.max(0, 41 - (rt.flags.ek || 0) - (rt.flags.principalsDead ? 2 : 0)), live = K1219FC_OFF ? 0 : tanoLiveCur(rt);
  return { a: Math.max(0, 4000 - (rt.flags.ak || 0)), a0: 4000, b: Math.max(hist, live) + tanoRearguard(rt.flags), b0: Math.max(61, live), casualtiesCounted: true };
};
tano.sides = { a: { name: '滝川の織田軍', mon: 'oda' }, b: { name: '武田の残る侍', mon: 'takeda' } };
tano.famous = [];
// 11/9 二巡（徳川D）：命懸けの戦場（lethal.js）と、この戦の怖さ（狭い谷道・柵の口から打って出る最後の抵抗）
tano.lethal = true;
tano.fearKind = tano.fearKind || { kind: '最後の抵抗', note: '狭い谷道と柵の口', w: { losses: 1.3, iso: 1.3 }, line: '死に物狂いで来るぞ！' };
tano.date = () => '天正十年三月十一日　春・午前';
tano.canSkip = (rt) => rt.phase === 'brief' && rt.t > 3 ? '下知まで待つ' : '';
tano.skip = (rt) => {
  if (rt.phase !== 'brief' || rt.over || rt.flags.ending) return;
  rt.flags.briefSkipped = true;
  tano.valley(rt);
};
// 人数には史料の異同がある。父子を含む四十一人という配分はこの戦の復元。
// 織田の総勢・各将の持ち場・川幅・道幅・光・鉄砲の合図・火・下知の台詞は補完。
tano.history = '天正十年三月十一日。信長公記は、滝川一益の軍が田野の平屋敷を囲み、武田の侍が打って出たと記す。下手の四郎作では小宮山友晴が討死し、鳥居畑で最も激しく戦った。土屋昌恒らは勝頼のそばで最後まで戦った。勝頼、信勝、北条夫人は田野で命を絶った。\n信長公記の侍は四十一人。侍女らは別に記され、四十一人が一行の総人数という意味ではない。父子を含めた守兵の配分と、織田方の四千人・備えごとの人数は遊びのための推定である。人数や最期の様子には別の伝えもある。\n崖道の「片手千人斬り」は後の伝え。道幅や鉄砲の合図、滝川・河尻の持ち場と下知は復元である。午前の時刻・日差し・天気も推定で、当日の晴天を確定したものではない。景徳院は戦の後に建てられた。\n甲斐の武田家はここで終わった。およそ三か月後、京の本能寺で信長の運命も変わる。';
// 最期を待つ間も、既存の自動操作で居所まで歩けるようにする。
// 12/12 20:58 UTC クラウド 田野の持ち主（act bot --mobile POSLOG 2057 の411秒〔失〕）：段の間（dp.on）は playbot が botBrainDepth の無い戦の頭を通さず、
//   共通の depthBot だけで歩いていた＝上の陣幕の内の詰まりの逃げ道（12/12 13:00〜20:05 の直し）が一度も効かず、本人が (133,-6) で幕越しの
//   父子の居所へ四十秒突き続けた（_tanoStill が立たないまま）。段の間もこの頭を通す（頭の中で depthBot を先に呼ぶので段の歩みは同じ・?k1212ty=0 で前）
// K1984（docs/specs/shijitsu/tano.md）：『信長公記』は最期を「巳刻」と記す。語りの推定の一文を直す（英訳は i18n_tano.js の末尾）。?k1984=0 で前
if (!/[?&]k1984=0(&|$)/.test(globalThis.location?.search || '')) tano.history = tano.history.replace('午前の時刻・日差し・天気も推定で', '信長公記は最期を巳の刻（午前十時ごろ）と記す。日差しと天気は推定で');
tano.botBrainDepth = !/[?&]k1212ty=0(&|$)/.test(globalThis.location?.search || '');
// 12/13 00:25 UTC クラウド 田野の持ち主（act bot --mobile POSLOG 0004：続きの段の間 _tanoStill が一度も立たず、陣幕の内 (133,-6) で四十秒〔失〕）：
//   共通の tokugawa_more.js が続きの段の間は戦の頭を包んで depthBot だけを回していた＝上の 21:13 の直しも効いていなかった。この頭は先に depthBot を呼ぶので通す（?k1212tq=0 で前）
tano.botOwnMore = !/[?&]k1212tq=0(&|$)/.test(globalThis.location?.search || '');
tano.botDuringEnding = (b) => !!b.flags.lastView && !b.flags.principalsDead;
const K1212RS_OFF = /[?&]k1212rs=0(&|$)/.test(globalThis.location?.search || '');
const K1219SM_OFF = /[?&]k1219sm=0(&|$)/.test(globalThis.location?.search || '');
const K1219OV_OFF = /[?&]k1219ov=0(&|$)/.test(globalThis.location?.search || '');
const K1219AI_OFF = /[?&]k1219ai=0(&|$)/.test(globalThis.location?.search || '');
const K1212TW_OFF = /[?&]k1212tw=0(&|$)/.test(globalThis.location?.search || '');
const K1212RH_OFF = /[?&]k1212rh=0(&|$)/.test(globalThis.location?.search || '');
const K1219MV_OFF = /[?&]k1219mv=0(&|$)/.test(globalThis.location?.search || '');
const K1224MV_OFF = /[?&]k1224mv=0(&|$)/.test(globalThis.location?.search || '');
const K1224UM_OFF = /[?&]k1224um=0(&|$)/.test(globalThis.location?.search || '');
const K1224AN_OFF = /[?&]k1224an=0(&|$)/.test(globalThis.location?.search || '');
const K1224AO_OFF = /[?&]k1224ao=0(&|$)/.test(globalThis.location?.search || '');
const K1225AS_OFF = /[?&]k1225as=0(&|$)/.test(globalThis.location?.search || '');
const K1224NU_OFF = /[?&]k1224nu=0(&|$)/.test(globalThis.location?.search || '');
const K1224AM_OFF = /[?&]k1224am=0(&|$)/.test(globalThis.location?.search || '');
const K1224NW_OFF = /[?&]k1224nw=0(&|$)/.test(globalThis.location?.search || '');
const K1224OH_OFF = /[?&]k1224oh=0(&|$)/.test(globalThis.location?.search || '');
const TN_NU = new WeakMap();   // 兵ごとの止まりの数え（上の k1224nu・六十m 内）
const TN_NUW = new WeakMap();  // その寄せ先の点（兵の字は増やさない）
const K1225EN_OFF = /[?&]k1225en=0(&|$)/.test(globalThis.location?.search || '');
const TN_EN = new WeakMap();   // 敵の move の組の軽い兵の止まりの数え（k1225en）
const TN_ENW = new WeakMap();  // その寄せ先の点
const K1225CS_OFF = /[?&]k1225cs=0(&|$)/.test(globalThis.location?.search || '');
const K1225AC_OFF = /[?&]k1225ac=0(&|$)/.test(globalThis.location?.search || '');
const K1225LA_OFF = /[?&]k1225la=0(&|$)/.test(globalThis.location?.search || '');
const TN_UM = new WeakMap();   // 兵ごとの止まりの数え（上の k1224um）
const K1219AS_OFF = /[?&]k1219as=0(&|$)/.test(globalThis.location?.search || '');
const K1219RP_OFF = /[?&]k1219rp=0(&|$)/.test(globalThis.location?.search || '');
const K1212TS_OFF = /[?&]k1212ts=0(&|$)/.test(globalThis.location?.search || '');
const K1212TY_OFF = /[?&]k1212ty=0(&|$)/.test(globalThis.location?.search || '');
tano.botBrain = (b, inp, { goTo }) => {
  inp.quickCmd = null;
  if (!b.player.u.alive) return;
  if (b.flags.ending) {
    if (b.flags.lastView && !b.flags.principalsDead) {
      const at = YARD_WITNESS;
      const route = valleyWay(b.army, b.player.u, at);
      goTo(b.player, inp, route.x, route.z, route === at ? 1 : 0.5);
    }
    return;
  }
  if (b.flags.started) depthBot(b, inp, goTo);
  else goTo(b.player, inp, -62, 4, 3);
  // 12/12 K804：共通の逆寄せの波の間は、十二m 内に敵が居なければ波の一番近い兵へ寄る（屋敷の平場では口を回る・伊賀と同じ手）
  if (!K1212TJ_OFF && b._k780j?.wave && !b._k780j.done && b.flags.started) {
    const jp = jikanPin(b), u0 = b.player.u;
    if (jp && Math.hypot(jp.x - u0.pos.x, jp.z - u0.pos.z) > 12) {
      // 12/12 20:05 UTC（act bot 1948 の一本：波が始まっても陣幕の内に居て、本人の止まり八十六秒・波は七十九m 先のまま討0）
      //   → 陣幕の内に居れば、まず口の真下から北へ出る（口の前に父子の居所が立てば口の西の端・東の端を三秒ずつ試す・?k1212ts=0 で前）
      const q0 = u0.pos, inMaku = !K1212TS_OFF && q0.x > 132.5 && q0.x < 143.5 && q0.z > -13.5 && q0.z < -5.5;
      const sx = inMaku ? [138, 136.6, 139.4][Math.floor(b.t / 3) % 3] : 0;
      const w = inMaku ? (Math.abs(q0.x - sx) > 0.8 && !(q0.z > -7 && q0.x > 136 && q0.x < 140) ? { x: sx, z: -7.5 } : { x: Math.min(139.5, Math.max(136.5, q0.x)), z: -3.5 })
        : inYard(u0.pos.x, u0.pos.z) && !inYard(jp.x, jp.z) ? valleyWay(b.army, u0, jp) : jp;
      goTo(b.player, inp, w.x, w.z, 2); return;
    }
  }
  // 12/12 クラウド 田野の持ち主（台帳 9925）：続きの段の場所が屋敷の西の口の外（oda_more2.js followAt）になった時、平場に居る bot は
  //   家と陣幕越しの敵を選べず（壁越しは外す）、段の場所へ真っ直ぐ歩いて家の壁に詰まった。近くに段の敵が居なければ、陣幕の口・家の東を回って西の口から出る
  const out = b.flags.k652m === 'on' && b.flags.tanoOut, u = b.player.u, p = u.pos;
  // 12/12 20:55 UTC クラウド 田野の持ち主（act bot --mobile 2045 の366秒〔失〕：崖道の殿の段で陣幕の内 (133,-6) に四十秒、命も討ちも変わらず突き続けた
  //   ＝段の場所の外し（tanoOut）が立たない回は下の詰まりの逃げ道が効かなかった）→ 続きの段の間、陣幕の内で詰まれば tanoOut が無くても口から出る（?k1212ty=0 で前）
  const makuIn = !K1212TY_OFF && !out && b.flags.k652m === 'on' && b.flags.started && p.x > 132.5 && p.x < 143.5 && p.z > -13.5 && p.z < -5.5;
  if (makuIn) {
    const st = b._tanoStill || (b._tanoStill = { x: p.x, z: p.z, t: b.t, hp: u.hp, k: 0 }), kills = b.stats?.kills ?? 0;
    if (Math.hypot(p.x - st.x, p.z - st.z) > 2 || u.hp < st.hp - 1 || kills !== st.k) { st.x = p.x; st.z = p.z; st.t = b.t; st.hp = u.hp; st.k = kills; }
    if (b.t - st.t > 8) {
      const sx = [136.6, 139.4, 138][Math.floor((b.t - st.t - 8) / 3) % 3];
      const w = Math.abs(p.x - sx) > 0.8 && !(p.z > -7 && p.x > 136 && p.x < 140) ? { x: sx, z: -7.5 } : { x: Math.min(139.5, Math.max(136.5, p.x)), z: -3.5 };
      inp.leftPressed = false;
      goTo(b.player, inp, w.x, w.z, 0.5);
    }
    return;
  }
  if (out && b.flags.started && inYard(p.x, p.z)) {
    const C = b.flags.dp?.cur;
    // 12/12 14:05 UTC（act bot --mobile 1357 の308秒〔失〕：陣幕の内 (133,-6) で、幕の外六m 内に来た崖道の殿へ四十秒突き続けた）→ 幕・塀越しの敵は近いと見ない（?k1212tw=0 で前）
    // 12/12 19:50 UTC（act bot --mobile 1937 の439秒〔失〕：陣幕の内 (133,-6) で命も減らず四十秒動かず＝近い敵を見たまま討ちにも出ず）
    //   → 屋敷の平場で八秒より長く二m 内に留まり、その間に傷も討ちも無ければ、近い敵が居ても口へ回る（?k1212ts=0 で前）
    const st = b._tanoStill || (b._tanoStill = { x: p.x, z: p.z, t: b.t, hp: u.hp, k: 0 }), kills = b.stats?.kills ?? 0;
    if (Math.hypot(p.x - st.x, p.z - st.z) > 2 || u.hp < st.hp - 1 || kills !== st.k) { st.x = p.x; st.z = p.z; st.t = b.t; st.hp = u.hp; st.k = kills; }
    const stuck = !K1212TS_OFF && b.t - st.t > 8;
    const near = !stuck && C?.groups?.some((g) => g?.units?.some((o) => o.alive && !o.fleeing && Math.hypot(o.pos.x - p.x, o.pos.z - p.z) < 6 && (K1212TW_OFF || !b.army.wallBetween?.(p, -1, o.pos))));
    if (!near) {
      // 陣幕の内からは、南の口（x 136〜140）の真下 (138,-8) まで幕の内を歩いてから北へ出る（(133,-6) から斜めに出ると幕の南の壁に当たって止まった・1303 の283秒〔失〕）
      // 12/12 19:55 UTC（act bot 1942 の426秒〔失〕：詰まりを見ても (133,-6)〜(133,-10) から東へ進めず＝口の前 (138,-6) に父子の居所の組が立つ）
      //   → 詰まった間は、口の西の端・東の端・奥の順に三秒ずつ行き先を替え、口の線の手前まで来たら真っ直ぐ北へ出る（?k1212ts=0 で前）
      const sx = stuck ? [136.6, 139.4, 138][Math.floor((b.t - st.t - 8) / 3) % 3] : 138;
      const w = p.x > 132.5 && p.x < 143.5 && p.z > -13.5 && p.z < -5.5 ? (Math.abs(p.x - sx) > 0.8 && !(stuck && p.z > -7 && p.x > 136 && p.x < 140) ? { x: sx, z: stuck ? -7.5 : -8.5 } : { x: stuck ? Math.min(139.5, Math.max(136.5, p.x)) : 138, z: -3.5 })
        : p.x >= 132.5 && p.z < 5 ? { x: 136, z: 6.5 } : valleyWay(b.army, u, out);
      if (!K1212TY_OFF) inp.leftPressed = false;   // 幕越しの父子の居所へ突き続けて足が止まらないよう、口へ回る間は突かない
      goTo(b.player, inp, w.x, w.z, 0.5);
    }
  }  // 12/19 08:40 UTC クラウド 田野の持ち主（act bot --mobile 0819 の310秒・0831 の336秒〔失〕「持ち場の務めを果たせず」：崖道の殿の段で本人が屋敷の柵の南西の隅 (104,16) に
  //   命百十のまま四十秒、振り続けた＝柵越しに打ち込み、段の「近くで戦った秒」も討ちも数えられなかった）
  //   → 続きの段の間、屋敷の柵の回り（x94〜150・z±24）で八秒より長く二m 内に留まり傷も討ちも無ければ、塀越しでない段の一番近い敵へ歩いて寄る
  //   （居なければ柵の外なら谷道の側 (96,±4) へ、内なら口から (90,0) へ出る・?k1219gt=0 で前）
  if (!K1219GT_OFF && b.flags.k652m === 'on' && b.flags.started && p.x > 94 && p.x < 150 && Math.abs(p.z) < 24) {
    const sg = b._tanoGate || (b._tanoGate = { x: p.x, z: p.z, t: b.t, hp: u.hp, k: 0 }), kills = b.stats?.kills ?? 0;
    // 12/27 05:15 UTC クラウド 田野の持ち主（act bot --mobile 0503 の593〜709秒〔倒れ〕：本人が南の柵の線の上 (120,16) に速0 で百十六秒挟まり、
    //   五〜七m 先の側近の鉄砲組に撃たれ続けて倒れた。撃たれて命が減るたびに詰まりの刻が始めに戻り、二十四秒の柵抜け（k1220fx）が一度も出なかった）
    //   → 柵の線の上では、傷を受けても詰まりの刻を戻さない（動いた・討った時だけ戻す）。?k1227fh=0 で前
    const onFence = !K1227FH_OFF && (Math.abs(p.z - 16) < 1.6 || Math.abs(p.z + 14) < 1.6 || Math.abs(p.x - 104) < 1.6 || Math.abs(p.x - 144) < 1.6);
    if (Math.hypot(p.x - sg.x, p.z - sg.z) > 2 || (!onFence && u.hp < sg.hp - 1) || kills !== sg.k) { sg.x = p.x; sg.z = p.z; sg.t = b.t; sg.hp = u.hp; sg.k = kills; }
    else if (b.t - sg.t > 8) {
      const C = b.flags.dp?.cur; let f = null, fd = 1e9;
      for (const g of C?.groups || []) for (const o of g?.units || []) {
        if (!o.alive || o.gone || o.fleeing || o.isStruct) continue;
        const d = Math.hypot(o.pos.x - p.x, o.pos.z - p.z);
        if (d < fd && !b.army.wallBetween?.(p, -1, o.pos)) { f = o; fd = d; }
      }
      if (fd > 2.5) inp.leftPressed = false;
      // 十六秒たっても動けなければ（寄る敵が歩けない斜面の向こう）、敵を追わず谷道の側へ出て寄せを待つ
      // 12/20 06:00 UTC クラウド 田野の持ち主（act bot --mobile 0549 の685〜765秒〔失〕：本人が南の柵の線の上 (120,16) に挟まり、速0 のまま八十秒。
      //   谷道へ出る行き先 (90,0) へ押しても柵の杭に当たり続けた）→ 二十四秒たっても動けず、柵の線（z±16・-14 の際・x104/144 の際）の上なら、
      //   庭の内・外・西・東へ二秒ずつ一歩ずつ踏み出して柵から抜ける（?k1220fx=0 で前）
      if (!K1220FX_OFF && b.t - sg.t > 24 && (Math.abs(p.z - 16) < 1.6 || Math.abs(p.z + 14) < 1.6 || Math.abs(p.x - 104) < 1.6 || Math.abs(p.x - 144) < 1.6)) {
        const k = Math.floor((b.t - sg.t - 24) / 2) % 4, sz = p.z > 0 ? 1 : -1;
        const st = [[0, -4 * sz], [-4, 0], [0, 4 * sz], [4, 0]][k];
        goTo(b.player, inp, p.x + st[0], p.z + st[1], 0.3);
      } else
      if (f && b.t - sg.t <= 16) goTo(b.player, inp, f.pos.x, f.pos.z, 1.5);
      else if (p.x < 104 || Math.abs(p.z) > 16) goTo(b.player, inp, 96, p.z > 0 ? 4 : -4, 1);
      else { const w = valleyWay(b.army, u, { x: 90, z: 0 }); goTo(b.player, inp, w.x, w.z, 0.5); }
    }
  } else b._tanoGate = null;
};
const K1219GT_OFF = /[?&]k1219gt=0(&|$)/.test(globalThis.location?.search || '');
const K1220FX_OFF = /[?&]k1220fx=0(&|$)/.test(globalThis.location?.search || '');
const K1227FH_OFF = /[?&]k1227fh=0(&|$)/.test(globalThis.location?.search || '');
// 武将の名簿（bushou_roster.js）から、この戦に出てまだ場にいない武将を足す（11/01 bushou_17_32）。
tano.nameRange = 55;   // 11/2 点付け（田野84：名札の重なり）：谷道の奥まで見通すと、崖道と柵の遠い将の名が重なって積み上がった。近づいた将だけ名を出す
tano.bushou = [{ name: '滝川益重', g: /^滝川の先手の槍$/, loose: false }];   // 11/18 クラウド田野：/滝川/ では人数の一番多い「滝川の後ろの手」（一益の後ろ）に先手の大将が付いた（布陣図の照らし）。先手の槍へ   // 11/2：土屋昌恒の衆にも入れると、崖道で二人の名札が重なった。11/3：小宮山は柵の守り（setup）に直に置く
// 四十一人と最初に示す五つの目標を保つ。別の敵や任務を途中へ挟まない。
export { tano };

// K651（11/29 クラウド 田野の持ち主）：戦場を建てる所だけ（兵・組・台詞・段を作らない）。元の setup の同じ所から呼ぶ（順は前のまま）。
//   武田編 d15 天目山（b_d15_tenmokuzan.js）は tanoField で同じ谷・川・屋敷を建て、武田の側から遊ぶ（docs/k651_howto.md の一〜三）。
export const TANO_FIELD = {
  *look(rt) {
    const W = rt.world;
    if (!W.tanoLookOf) {
      const lookOf = W.tanoLookOf = W.lookOf.bind(W);
      W.lookOf = (key) => { const L = lookOf(key); if (key === 'day') { L.sunDir.set(14, 80, 92).normalize(); L.hemiI *= 1.4; } return L; };
      W.setTime(W.timeKey || 'day');
    }
    W.sunOffset.set(14, 80, 92).normalize().multiplyScalar(120);
    // 急な山肌に影自身の縞を残さない。田野の光だけを調整する。
    W.sun.shadow.normalBias = 0.12;
    // 低い朝日が当たる切岸へ、影の深さを押し込みすぎて網目を出さない。
    // 影の大きさ・光源・足場は保ち、この戦の深さの補正だけを弱める。
    W.sun.shadow.bias = -0.00008;
    W.skyMat.uniforms.sunDir.value.copy(W.sunOffset).normalize();
    W.look.sunDir.copy(W.skyMat.uniforms.sunDir.value);
    // 谷の陰でも袖・手・威糸を読める散乱光。
    // この戦の既存の光だけを調整し、光源や毎コマの処理は増やさない。
    W.baseHemi = W.hemi.intensity * 1.6;
    W.hemi.intensity = W.baseHemi;
    W.hemi.groundColor.setHex(0x665d4b);
    // 乾いた谷道が空を白く映さないよう、この戦の地面だけ照りを抑える。
    // 人の陰を見せる散乱光と、道・川岸の足場は保つ。
    W.terrain.material.envMapIntensity = 0.12;
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    W.terrain.material.roughness = 1;
    // 土塊と足形の同じ絵を敷き詰めず、粒と連続した土色を共有する。足跡と轍は既存の処理に任せる。
    W.groundU.tDirt.value = dirtTex(true);
    W.groundU.tMud.value = mudTex(true);
    // 近い川岸も粒の土を共用し、切岸に同じ網目の絵を並べない。
    W.groundU.tBank.value = W.groundU.tDirt.value;
    yield 1; tanoWoods(rt);
    yield 1; tanoRoadGround(rt);
    tanoRoadWear(rt);
    tanoFieldLife(rt);
    yield 1; yield* tanoHamletK(rt);
  },
  // fenceTeam：屋敷の柵と物見の井楼の側（元の戦は武田＝1。d15 は本人の側＝0）
  *yard(rt, fenceTeam = 1) {
    const F = rt.flags, W = rt.world;
    const stream = W.def.streams[0], surface = stream.surface;
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    if (surface && stream.mesh) {
      const positions = stream.mesh.geometry.attributes.position;
      let level = Infinity;
      for (let i = 0; i < surface.length; i += 3) {
        level = Math.min(level, surface[i + 2]);
        surface[i + 2] = level;
        positions.setY(i / 3 * 2, level); positions.setY(i / 3 * 2 + 1, level);
      }
      positions.needsUpdate = true; stream.mesh.geometry.computeVertexNormals();
      stream.mesh.geometry.computeBoundingSphere();
    }
    yield 1; tanoRiver(rt, stream);
    yield 1; tanoBrook(rt);
    // 谷・平屋敷の柵は信長公記。崖道の寸法と鉄砲の運用は遊びのための復元。
    // 城ではなく民家を囲む急ごしらえの柵。西の口だけは六メートル開ける。
    yield 1; F.fence = yield* wallLineK(rt, [[104, -3], [104, -14], [144, -14], [144, 16], [104, 16], [104, 3]], { team: fenceTeam, hp: 180, name: '田野の柵', segLen: 6, meshOpt: { h: 1.8 } });
    // 黒い板倉に見せず、土壁・格子・礎石を既存の近景用の家で示す。
    // 屋敷の位置・戸口・当たりは変えず、壁の仕上げだけを復元する。
    yield 1; rt.scene.add(hut(W, 128, 0, 7, 5, 0.2, { wall: 0xa18e70, minka: false, groundedHome: true }));
    // 11/18 クラウド（田野の持ち主・journey ④「竹束や岩の陰から寄り、矢が尽きるのを待つ」）：鳥居畑の柵の手前、道の両脇（道から八歩外）に
    //   滝川方の竹束を二つ。柵の口（104,0）へ向け、屋敷の弓の矢を受ける。道と柵の口の前は空け、兵の並びは変えない。
    rt.scene.add(...tanoJoin([[88, -10, 0.25], [89, 9, -0.25]].map(([x, z, r]) => takataba(W, x, z, Math.PI / 2 + r))));
    // 民は屋敷の柵内に足さず、山側の里の家の前で遠巻きに見物する。
    rt.scene.add(hut(W, 86, -47, 5, 4, 0, { wall: 0x9b876b, groundedHome: true }), hut(W, 150, -47, 5, 4, 0, { wall: 0x8f7e63, groundedHome: true }));
    // 山あいの里の百姓家をもう一軒（谷に家が見えなかった。10/28）。位置は推定。道と川岸は空ける。
    rt.scene.add(hut(W, 116, -50, 6, 4.5, .1, { wall: 0x95826a, groundedHome: true }));
    // 道沿いに残る作業小屋は推定の補景。軍の施設とは断定しない。
    // 道・射線から外し、当たりと民の発生を足さない。屋根と土壁の材質は既存の物を共用。
    for (const [x, z, rot] of [[-108, -19, .15], [-18, -20, -.2]]) {
      rt.scene.add(hut(W, x, z, 4.8, 3.6, rot, { h: 2, wall: 0x94816b, groundedHome: true, minka: false, solid: false, thatchTies: true }));
    }
    // 崖道の幟は山側の肩へ。兵と肩越しの目が通る道の内に大きな布を立てない。
    for (const [x, z] of [[-40, -7], [34, -10], [108, -9], [140, 8]]) {
      const n = nobori(W, x, z, 'takeda', 5);
      rt.scene.add(n);
      if (x === 140) { F.lastNobori = n; n.userData.noFreeze = true; }   // 屋敷の庭の武田の幟。最期の後に倒れる（凍らせない）
    }
    // 11/18 クラウド（journey 4:30「勝頼の床几」）：父子の居所（138,-6）の後ろに勝頼の床几。最期の後に横倒しになる
    { const st = shogi(W, 140.5, -7.5, -Math.PI / 2); st.userData.noFreeze = true; rt.scene.add(st); F.lastShogi = st; }
    // 11/18 クラウド（田野の持ち主 09:31・journey 4:30「北条夫人の小袖と経」）：床几の脇に低い経机と開いた経、畳んだ小袖を一枚。
    //   作る時だけ形と材質を作り、三つの描画で済ます。当たりは持たせない（通り道を変えない）。寸法と色は復元値。
    {
      const gx = 142.2, gz = -9.2, gy = W.heightAt(gx, gz), grp = new THREE.Group();
      const lac = new THREE.MeshStandardMaterial({ color: 0x1c1512, roughness: 0.45 });
      const legs = [new THREE.BoxGeometry(0.62, 0.035, 0.32).translate(0, 0.3, 0)];
      for (const sx of [-0.27, 0.27]) legs.push(new THREE.BoxGeometry(0.05, 0.28, 0.28).translate(sx, 0.14, 0));
      grp.add(new THREE.Mesh(mergeGeometries(legs), lac));
      const sutra = mergeGeometries([-1, 1].map((s) => new THREE.BoxGeometry(0.2, 0.012, 0.26).rotateZ(-s * 0.12).translate(s * 0.1, 0.33, 0)));
      grp.add(new THREE.Mesh(sutra, new THREE.MeshStandardMaterial({ color: 0xd8cfb4, roughness: 0.9 })));
      const kosode = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.42).translate(0.05, 0.03, 0.62), new THREE.MeshStandardMaterial({ color: 0x6a4a5a, roughness: 0.95 }));
      grp.add(kosode);
      grp.position.set(gx, gy, gz); grp.rotation.y = -Math.PI / 2;
      grp.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
      rt.scene.add(grp);
    }
    // 11/18 K358（物差し3・写真）：屋敷の前で本人の後ろに滝川の四千が見えず、一人で歩いているようだった。
    //   谷道の両肩に滝川の幟の列、鳥居畑の手前（柵の口の西）に寄せ手の幟の林を立てる（幟は束で描くので軽い。道の内には立てない）。
    const roadZ = (x) => { for (let i = 1; i < ROAD.length; i++) if (x <= ROAD[i][0]) { const [a, b] = [ROAD[i - 1], ROAD[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return 0; };
    // 11/18 クラウド（田野の持ち主 17:55・⑥初めての目）：開戦の写真で、兵のいない道の両肩に十一歩おきの幟が柵のように一列に並び、祭りの参道に見えた。
    //   同じほどの数（四十余本）のまま、組ごとに一、二本ずつ寄せて立て（組の止まった所）、間を空ける。位置と高さを少しずつ揃えない（決まった揺らぎ・毎回同じ）。
    for (let x = -170, i = 0; x <= 50; x += 11, i++) for (const s of [-1, 1]) {
      if ((i + (s > 0 ? 1 : 0)) % 3 === 2) continue;   // 三つに一つは空けて、組と組の間を作る
      const k = x * 1.7 + s * 2.1, bx = x + (s > 0 ? 4 : 0) + Math.sin(k) * 2.5, bz = roadZ(x) + s * (7.5 + Math.cos(k * 1.3) * 1.2);
      const kind = x < -140 ? 'oda' : 'takigawa';
      rt.scene.add(nobori(W, bx, bz, kind, 5.2 + (Math.sin(k * 2.7) + 1) * 0.35));
      if (i % 2 === 0) rt.scene.add(nobori(W, bx + 1.3 + Math.cos(k) * 0.4, bz + s * (0.9 + Math.sin(k * 3.1) * 0.4), kind, 5.0 + (Math.cos(k * 1.9) + 1) * 0.4));   // 組の二本目（寄せて）
    }
    for (let x = 58; x <= 92; x += 6) for (const dz of [-15, -11, 11, 15]) rt.scene.add(nobori(W, x + (dz > 0 ? 3 : 0), roadZ(x) + dz, 'takigawa', 5.5));
    // 屋敷の柵の外の両脇（南北）にも囲む滝川の幟を並べ、柵の口の前から見て左右に寄せ手の旗が立つようにする（信長公記：平屋敷を囲む）
    for (let x = 96; x <= 148; x += 6) for (const z of [-22, -27, 24, 29]) rt.scene.add(nobori(W, x + (z > 0 ? 2 : 0), z, 'takigawa', 5.5));
    // 11/8 陣立ての見せ場（物見台）：谷の奥の武田の備（陣立ての二陣・本陣）は、道の膨らみと霞で持ち場から見えなかった。
    //   谷が開く所の山側の平らに、武田の物見の井楼と幟を立てて備の在りかを示す。井楼と幟だけ霧を抑える。位置と形は推定
    {
      //   南の肩（谷の右手）は持ち場からの目線を尾根がふさぐので、谷の北の平らへ
      const mark = [yagura(W, 70, 6, { mon: 'takeda', team: fenceTeam, rot: -Math.PI / 2 })];
      for (const [x, z] of [[66, 8], [75, 8], [74, 2]]) mark.push(nobori(W, x, z, 'takeda', 6));
      for (const m of mark) rt.scene.add(m);
      farSight(mark, { cap: 0.3, from: 50, to: 100, far: 190 });
    }
    // 勝頼の最後の陣：屋敷を武田菱の陣幕で囲み、俵と捨てた荷を寄せる（何も無い屋敷の庭に見えていた。10/28）。陣幕の位置と寸法は推定。
    // 当たりは足さず（solid: false）、柵の口・屋敷の戸口・道は空ける。
    // 11/8 critic60 田野 26：囲いが道をまたぎ、道の真ん中に縞の幕が二枚立って見えた。道の脇（屋敷の奥）へ寄せ、口を道へ向ける
    rt.scene.add(jinmaku(W, 138, -9.5, 11, 8, 4, { mon: 'takeda', solid: 'player' }));
    // 12/05 11:45 クラウド 田野の持ち主（⑥写真 1135_3：最期の見届けで、肩越しの目のすぐ前に俵の山が大きく写り、父子の場を塞いだ）：
    //   幕の内の俵は、見届けの立ち所 (137,-9.5) と父子 (138〜140,-4〜-7) の間を外し、幕の北西の奥の隅へ、布の壁に付けて寄せる（壁との間に兵が挟まって俵の上に立つように見えた・1142_3。数・形は同じ）。
    //   12/12 クラウド 田野の持ち主（重さ）：庭の三つの俵の山（柵の口の脇・屋敷の前・幕の内の隅）は同じ材質なので一つの描きに（前は三つ。置き場・形は同じ）
    rt.scene.add(...tanoJoin([tawara(W, 138, 7, 0.2, 3), tawara(W, 112, 10, 0.5, 4), tawara(W, 133.05, -12.85, 0, 3)]));
  },
};
export const TANO_WORLD = tano.world;
export const TANO_AT = { road: ROAD, river: RIVER, narrow: NARROW, tano: TANO, yard: { x0: 104, x1: 144, z0: -14, z1: 16, gate: { x: 104, z: 0 } }, lords: { x: 138, z: -6 } };
export function* tanoField(rt, fenceTeam = 0) {
  timeslipField(rt);
  yield* TANO_FIELD.look(rt);
  yield* TANO_FIELD.yard(rt, fenceTeam);
  // 元の setup と同じ崖道の切岸・川岸の足場（地形の判定だけ。段や兵の動きは足さない）。d15 の act bot で味方の組が崖道の南の切岸へ上がって止まった（11/29）
  const W = rt.world;
  (W.noClimb || (W.noClimb = [])).push((x, z) => tanoCliffBlocked(W, x, z));
  const walk0 = W.walkable;
  W.walkable = function (x, z, y) { return tanoBankFoot(this, x, z) && walk0.call(this, x, z, y); };
  const bodies0 = rt.army.bodies;
  rt.army.bodies = function (u, dt) {
    const x = u.pos.x, z = u.pos.z, safe = u.alive && !u.isStruct && tanoBodyFoot(W, x, z);
    bodies0.call(this, u, dt);
    if (!safe || tanoBodyFoot(W, u.pos.x, u.pos.z)) return;
    if (tanoBodyFoot(W, u.pos.x, z)) u.pos.z = z; else if (tanoBodyFoot(W, x, u.pos.z)) u.pos.x = x; else { u.pos.x = x; u.pos.z = z; }
  };
}

// K674（11/26 Sanae）：勝った後の史実の続きの段。oda_more2.js
import { odaMore2, MORE2 } from "./oda_more2.js";
// 12/23 22:15 UTC クラウド 田野の持ち主（act bot --mobile 描かず 2200 の465秒 倒れ：秋山の段の始め二秒で、初めの槍組十三人と後の寄せ九人の二十二人が一度に本人へ寄り、
//   命110 から二十秒で倒れた）：初めの組も本人へ寄せる段（小原・秋山・土屋・山の逃げ手）だけ、後の寄せを十二秒目にする（数・強さ・任務は同じ・?k1223lt=0 で前）
//   12/24 01:40 UTC：共通の oda_more2.js に書くと重さの帳が九戦を測り箱で終わらないので、b_tano.js から田野の段だけに当てる
//   12/24 02:45 UTC：重さの帳の測り（始めの四十秒）で描く回数を三割増やしたので、今は ?k1223lt=1 の時だけ当てる（既定は前のまま）
//   12/24 04:25 UTC：読み込みの時でなく、戦が六十秒を過ぎてから（続きの段は勝った後なので必ずその後）一度だけ当てる＝測りの四十秒に掛からない。既定で当て、?k1223lt=0 で前
const K1223LT_OFF = /[?&]k1223lt=0(&|$)/.test(globalThis.location?.search || '');
const tanoLtApply = () => { for (const r of MORE2?.tano?.rows || []) if (r.fight?.foes?.[0]?.hunt && r.fight.later?.[0]) r.fight.later[0].t = 12; };
if (!K1223LT_OFF) { let done = false; const ft1 = tano.flowTick;
  tano.flowTick = function (rt, ...a) { if (!done && (rt.t || 0) > 60) { done = true; tanoLtApply(); } return ft1.call(this, rt, ...a); }; }
// 12/19 11:50 UTC クラウド 田野の持ち主（act bot --mobile 0825・0836 の〔失〕二本：本人が屋敷の柵の内 (104〜120,16) に居て段の場所が西の口 (100,0) になった時、
//   秋山の槍組が口から真っ直ぐ歩ける南の斜面の向こう (128,45) に湧き、屋敷の南の縁（z18〜20 は歩けない）に阻まれて本人へ届かず六十秒切れ）
//   → 西の口から寄せる時（rt.flags.tanoOut）は、口より東（屋敷の外の南北）には湧かせず、谷道の側だけから選ぶ（?k1219so=0 で前）
//   12/19 14:05 UTC：共通の oda_more2.js（tanoFrom）に書くと重さの帳が九戦を測り一時間を越えるので、田野の出所の選び（fromAt）の外から、
//   選びの間だけ「口と候補の間に塀がある」（wallBetween の P＝口・-1）に口より東の候補を入れて外す（tanoFrom の外しは全部同じ continue なので選ぶ所は同じ）
const K1223MV_OFF = /[?&]k1223mv=0(&|$)/.test(globalThis.location?.search || '');
const K1219RD_OFF = /[?&]k1219rd=0(&|$)/.test(globalThis.location?.search || '');
const K1219SO_OFF = /[?&]k1219so=0(&|$)/.test(globalThis.location?.search || '');
if (MORE2?.tano?.fromAt && !K1219SO_OFF) { const f0 = MORE2.tano.fromAt;
  // 12/19 16:55 UTC クラウド 田野の持ち主（act bot --mobile 1646 の二本の〔失〕：599秒 側近の組が (90,44)・534秒 土屋の兵が (66,27) の南の斜面（日川の向こう）に湧き、
  //   行き先 (100,0)・(70,-4) の谷道へ下りられず、本人は柵の際 (105,16) で寄れないまま六十秒切れ）→ 谷道（ROAD）から十八m より離れた候補は、口の有無にかかわらず塀越しとして外す（?k1219rd=0 で前）
  MORE2.tano.fromAt = (rt, P, d) => { const O = rt.flags?.tanoOut, A = rt.army; if ((!O && K1219RD_OFF) || !A) return f0(rt, P, d);
    const own = Object.prototype.hasOwnProperty.call(A, 'wallBetween'), wb = A.wallBetween;
    A.wallBetween = (a, s, q) => (s === -1 && q && ((O && a === O && q.x > O.x - 4) || (!K1219RD_OFF && roadDistance(q.x, q.z) > 18))) || (wb ? wb.call(A, a, s, q) : false);
    try { return f0(rt, P, d); } finally { if (own) A.wallBetween = wb; else delete A.wallBetween; } }; }
import { jikanHold, jikanPin, JIKAN, jikanFrozen } from './k780_jikan.js';
import { REALCAP_Q } from './device_tier.js';
import { drainSteps, kStep } from './setup_steps.js';
import { timeslipFieldK } from './timeslip_field.js';
import { wallLineK, allyGroupK, enemyGroupK } from './bhelp.js';
{ const ft0 = tano.flowTick; tano.flowTick = function (rt, ...a) { if (rt.flags.k652m === 'on') return undefined; return ft0.call(this, rt, ...a); }; }
// 12/05 16:15 UTC クラウド 田野の持ち主（act bot 描かず 1602：段5「土屋昌恒を退け」のまま 183→879秒、七百秒待った）
//   描かずの数え：柵の守兵が崩れずに谷道の後ろ (67,-13) へ取り残され、本人は屋敷の庭 (x 120〜140) に居るのに「戦う守兵が居る」で続きの段が始まらなかった。
//   本人が屋敷の庭（x 100 より先）に居る時は、本人より三十歩以上後ろに取り残された守兵は待ちの数に入れない（屋敷の守兵は今のまま待つ）。
// 01/02 13:50 UTC 同：足し合わせの形で留めの試し 入り 77秒・切り 186秒を見たので既定入りに戻す・?k0102tl=0 で前
const K0102TL_OFF = /[?&]k0102tl=0(&|$)/.test(globalThis.location?.search || '');
const K0102PS_OFF = /[?&]k0102ps=0(&|$)/.test(globalThis.location?.search || '');
const tanoFightingAhead = (rt) => (g) => {
  if (!fighting(g)) return false;
  const px = rt.player.u.pos.x;
  return px < 100 || g.units.some((u) => tanoFighter(u) && u.pos.x > px - 30);
};
// 12/12 13:15 UTC クラウド 田野の持ち主（K804「15分くらいでいい」・台帳 9904）：一戦が 7〜10分で終わるのは、共通の逆寄せ（k780_jikan.js）を最期の後で done にして通さないため。
//   続きの段が済んだ時（最期の前）に、十二分より前なら共通の逆寄せ（波の数・人数は共通の物差し）を始め、波が済んだら（k780Resume）一秒後に元の結末へ。?k1212tj=0 で前
//   （win は続きの段の済みで一度だけ呼ばれるので、戻りで呼び直す。13:05 の試しはこれが無く 2080秒の打ち切りになった）
const K1212TJ_OFF = /[?&]k1212tj=0(&|$)/.test(globalThis.location?.search || '');
const K1212TF_OFF = /[?&]k1212tf=0(&|$)/.test(globalThis.location?.search || '');
const K1212TR_OFF = /[?&]k1212tr=0(&|$)/.test(globalThis.location?.search || '');
{ const win1 = tano.win;
  tano.win = function (rt, ...a) {
    const F = rt.flags;
    if (!K1212TJ_OFF && !F.tanoJ && !F.ending && F.k652m === 'done' && rt.player.u.alive && (rt.t || 0) < JIKAN.MIN && !rt._k780j?.done &&
        !F.defenders.some(tanoFightingAhead(rt))) {
      F.tanoJ = 1;
      const m0 = rt.tracker.main;
      rt.tracker.main = true;
      if (jikanHold(rt, { scriptedEnd: true }, 4)) return;
      rt.tracker.main = m0;
    }
    return win1.call(this, rt, ...a);
  };
  // 12/12 13:55 UTC クラウド 田野の持ち主（act bot --mobile 1343：命が二割を切って逆寄せを締めた 636秒、締めが命の下限を外した後に
  //   本人を囲んだ取って返す新手の十二人が残り、元の結末へ戻る前の一秒で斬られて 637〜640秒に倒れ〔失〕）：
  //   戻る時は、取って返す新手の残りを退かせ（崩れて東の山へ逃げる）、結末に入るまで本人の命の下限を二割に保つ。?k1212tr=0 で前
  tano.k780Resume = (rt) => { rt.tracker.main = null; rt.flags.tanoJ = 2;
    if (!K1212TR_OFF) {
      const me = rt.player.u, f0 = me.hpFloor || 0;
      for (const g of rt.army.groups || []) if (g?.name === '取って返す新手' && g.units) { g.noRout = false; g.routed = true; g.order = 'flee'; g.fleeSet = true; g.fleeDir = { x: 1, z: 0 }; g.morale = 0; for (const u of g.units) if (u.alive && !u.invuln) u.fleeing = true; }
      me.hpFloor = Math.max(f0, 0.2);
      // 12/13 00:30 UTC クラウド 田野の持ち主（act bot --mobile 0016 の702秒 倒れ：戻りの一・五秒で下限を外した後、最期の見届けへ歩く陣幕の内 (139,-6) で
      //   段の残りの側近の組・側近の鉄砲組に斬られた）→ 結末に入ったら最期（principalsDead）まで下限を保つ（結末に入らなければ三秒で外す・四十五秒で必ず外す・?k1212tf=0 で前）
      const fl = Math.max(f0, 0.2), t0 = rt.t || 0, F = rt.flags;
      const rel = () => { if (me.hpFloor !== fl) return; if (K1212TF_OFF || rt.over || F.principalsDead || (rt.t || 0) - t0 > 45 || (!F.ending && (rt.t || 0) - t0 > 3)) me.hpFloor = f0; else rt.after(1, rel); };
      rt.after(1.5, rel);
    }
    rt.after(1, () => { if (!rt.over) rt.def.win(rt); }); return true; };
}
// 12/25 19:55 UTC クラウド 田野の持ち主（K1497「達成の印が頻繁に出ると簡単すぎる」「10こミッションなら10チェック」）：act bot --mobile 描かず 1935 の三本で、
//   勝った後の続きの十段が一つ五〜六十秒ごとに〔済〕を出し（1935-2 は 283→323秒の四十秒に六段）、一戦の印が二十近く。山中・岩石城（K1225ym3・GAN65）と同じく束ねる：
//   庭の近習と土屋の兵はそのまま、間の八段を二つずつ四段に（後の組は先の組を崩せば来る二の寄せ・whenClear）。十段→六段。敵の数・強さ・寄せ方・台詞は同じで、
//   一段に骨を折る量が倍に。二つ寄せる段は刻限を百十秒に。刻切れで本人が一人も討たずに済んだ段は〔済〕を出さない（timeoutNoMark）。?k1225tj=0 で前
if (!/[?&]k1225tj=0(&|$)/.test(globalThis.location?.search || '') && MORE2?.tano?.rows) {
  const R = MORE2.tano.rows, fi = R.map((r, i) => (r.fight ? i : -1)).filter((i) => i >= 0);
  if (fi.length === 10) {
    // 12/26 04:50 UTC クラウド 田野の持ち主（act bot 0358-2 の494〜624秒：『秋山の槍組』十九人と中間を崩す前、三十秒目に『側近の組』十九人と鉄砲組が重なって湧き、
    //   本人の周りの敵が三十六〜三十九、気力 0〜15 のまま百三十秒一人も討てなかった）→ 二の寄せは先の組を崩せば来る形のまま、刻で来る控えを三十秒から六十秒へ。
    //   敵の数・強さ・刻限百十秒・台詞は同じ。?k1226tjw=0 で前
    const T2 = /[?&]k1226tjw=0(&|$)/.test(globalThis.location?.search || '') ? 30 : 60;
    const join = (a, b, who, line) => { const f = R[fi[a]].fight, g = R[fi[b]].fight;
      // 12/26 23:55 UTC クラウド 田野の持ち主（台帳 22:10・22:16・23:15：束ねた段で倒れる三本に二本は、受けた傷の計が百六十〜百七十と少ないのに倒れた。
      //   束ねる前は二つの段の間に休み（命を九割へ）があったが、束ねて外したので百十秒のあいだ命が戻らない）→ 二の寄せが来る時に、外した休みの半ばだけ息を継ぐ
      //   （命が六割より下なら六割へ。休みの九割より少なく、二の寄せの数・強さ・刻は同じ）。?k1226tbr=0 で前
      const sayL = /[?&]k1226tbr=0(&|$)/.test(globalThis.location?.search || '') ? line : (rt) => {
        const u = rt?.player?.u; if (u?.alive && u.maxHp && u.hp < u.maxHp * 0.6) u.hp = u.maxHp * 0.6; return line; };
      f.later = [...(f.later || []), { t: T2, whenClear: true, say: [who, sayL], foes: g.foes }];
      f.later.push(...(g.later || []).map((w) => ({ ...w, t: T2 + (w.t || 0) + 8, whenClear: false })));
      f.limit = f.max = 110; };
    join(1, 2, '滝川の組頭', '崖道は開いた。橋の袂にも武田の兵が残っておる、押せ！');
    join(3, 4, '織田の侍', '若殿の近習が斬って出たぞ！　囲め！');
    join(5, 6, '滝川の組頭', '谷の奥に小原の兄弟の組が残る。破れ！');
    join(7, 8, '織田の侍', '御屋形の側近が最後の組を出した！');
    for (const i of [fi[8], fi[6], fi[4], fi[2]]) R.splice(R[i - 1]?.rest ? i - 1 : i, R[i - 1]?.rest ? 2 : 1);   // 束ねた段とその前の休みを外す（後ろから）
    MORE2.tano.timeoutNoMark = true;
    MORE2.tano.en.push(['崖道は開いた。橋の袂にも武田の兵が残っておる、押せ！', 'The cliff path is open. Takeda men still hold the foot of the bridge. Push!'],
      ['若殿の近習が斬って出たぞ！　囲め！', 'The young lord\'s pages are sallying out! Surround them!'],
      ['谷の奥に小原の兄弟の組が残る。破れ！', 'The Ohara brothers\' squad holds the far valley. Break them!'],
      ['御屋形の側近が最後の組を出した！', 'The lord\'s close advisers have sent out the last squad!']);
  }
}
// 12/25 21:35 UTC クラウド 田野の持ち主（K1497「達成の印が一戦に数回まで」）：act bot --mobile 描かず 2130 の二本で印（objDone）を数えると一戦八〜九。
//   束ねた後も続きの六段が一つずつ〔済〕を出し、2130-2 は 382→397→424秒の四十二秒に三つ。岩石城・千石堀・太田・河田・八王子と同じ共通の quietWin で、
//   続きの段は終いの段だけ〔済〕・前の五段は勝てば黙って次の札へ（段・敵の数・強さ・刻限・台詞は同じ）。印は続きの終い＋侍大将＋本筋＋庭の四つ。?k1225tqw=0 で前
if (!/[?&]k1225tqw=0(&|$)/.test(globalThis.location?.search || '') && MORE2?.tano) MORE2.tano.quietWin = true;
odaMore2(tano, 'tano',(rt) => !rt.flags.ending && rt.player.u.alive && !rt.flags.defenders.some(tanoFightingAhead(rt)));

// 12/19 06:45 UTC クラウド 田野の持ち主（act bot --mobile 0338 の697〜753秒 ★★・0618 の571秒 ★★：共通の逆寄せ『取って返す新手』二十一人が屋敷の東 (158,21)・北東 (146,-18) に湧き、
//   速さ0のまま重なった）。照らすと屋敷（柵 x104〜144）の北の縁 z-16〜-24・南の縁 z18〜20 は歩けない斜面で、屋敷の東から本人へは歩いて寄れない（口は西の一つだけ）。
//   共通の出所（k830WaveSpot）は湧かせた時の真っ直ぐの線だけを見るので、本人が庭へ入ると寄れなくなる。
//   → 新手は本人の西の谷道（ROAD）の上、五十〜九十m の所に湧かせ、谷道から西の口を通って寄せる（人数・強さ・波の数は共通のまま。?k1219wv=0 で前）
const K1219WV_OFF = /[?&]k1219wv=0(&|$)/.test(globalThis.location?.search || '');
const K1220WP_OFF = /[?&]k1220wp=0(&|$)/.test(globalThis.location?.search || '');
const K1223WA_OFF = /[?&]k1223wa=0(&|$)/.test(globalThis.location?.search || '');
let tanoWavePop = false;
const tanoSeen = (rt, q) => { try { return seenSpot(rt, q.x, q.z, 8); } catch (e) { return true; } };
const K0102NR_OFF = /[?&]k0102nr=0(&|$)/.test(globalThis.location?.search || '');
const tanoFrame = (rt, q) => { try { return inFrameSpot(rt, q.x, q.z, 14); } catch (e) { return true; } };
tano.k780WavePlace = (rt, p) => {
  if (K1219WV_OFF || !p) return null;
  const W = rt.world, gate = { x: 100, z: 0 };
  const line = (a, b) => { for (let j = 1; j < 12; j++) if (W?.walkable?.(a.x + (b.x - a.x) * j / 12, a.z + (b.z - a.z) * j / 12) === false) return false; return true; };
  const viaGate = p.x > 100;
  // 12/23 02:50 UTC クラウド 田野の持ち主（act bot --mobile 描かず 0200 の429秒・0238 の487秒：逆寄せ八波を七十秒で使い切り、本人の討ち 1〜2。
  //   波の出所 谷(-78,1)〜(-162,2) が滝川の後備え（(-69〜-208) の持ち場）のただ中で、新手は湧いた所で後備えに崩され、本人へ一人も届かず次の波へ進んでいた）
  //   → 味方の組（五人より多い・崩れていない）の真ん中から三十m 内の出所は選ばない。本人が屋敷の外（x 80 より西）に居る時は、武田の側（本人の東・谷道の上で屋敷の口まで）の出所も見る。
  //   空いた出所が無ければ前の通り。人数・強さ・波の数は共通のまま。?k1223wa=0 で前
  const allyC = K1223WA_OFF ? [] : (rt.army?.groups || []).filter((g) => g.team === (rt.player?.u?.team ?? 0) && !g.routed && !g.civ && (g.count || 0) > 5 && g.center).map((g) => g.center());
  const clear = (q) => allyC.every((c) => Math.hypot(c.x - q.x, c.z - q.z) > 30);
  let best = null, bd = 1e9, hid = null, hd = 1e9, cb = null, cbd = 1e9, ch = null, chd = 1e9;
  // 01/02 11 UTC クラウド 田野の持ち主（act bot 描かず POSLOG 1秒・spawnGuard の前で組の持ち場を取った：谷(16,0) を選んでも組は (-39,0) に立ち、六波とも本人から百二十四m）：
  //   根＝共通の enemyGroupK の K1228 ①（持ち場が本人の八十m 内なら、fixed・popOk に関わらず見えない所へ五十五m 余りずらして歩かせる）。七十m を狙う出所は毎波それに掛かり、
  //   三波目は本人の後ろ（東 九十七m）へ回された。→ 出所を八十二〜百m（狙い八十六m）・K1228 と同じ枠の見え（inFrameSpot 十四m）の外から選ぶ＝共通のずらしに掛からず、選んだ所に立つ。
  //   そこに出所が無ければ前の五十〜九十m で選び直す（前と同じ）。人数・強さ・波の数・出し入れは同じ・?k0102nr=0 で前・紙 docs/specs/tano_0102nr.md
  const pick = () => {
  best = null; bd = 1e9; hid = null; hd = 1e9; cb = null; cbd = 1e9; ch = null; chd = 1e9;
  for (let i = 0; i < ROAD.length - 1; i++) {
    const [ax, az] = ROAD[i], [bx, bz] = ROAD[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 5);
    for (let k = 0; k <= n; k++) {
      const q = { x: ax + (bx - ax) * k / n, z: az + (bz - az) * k / n };
      const east = !K1223WA_OFF && p.x < 80 && q.x >= p.x + 20 && q.x <= 100;
      if (q.x > Math.min(p.x, 100) - 20 && !east) continue;
      const d = Math.hypot(q.x - p.x, q.z - p.z), e = Math.abs(d - (nr ? 86 : 70));
      if (d < (nr ? 82 : 50) || d > (nr ? 100 : 90) || W?.walkable?.(q.x, q.z) === false) continue;
      if (viaGate ? !(line(q, gate) && line(gate, p)) : !line(q, p)) continue;
      const seen = K1220WP_OFF || tanoSeen(rt, q) || (nr && tanoFrame(rt, q));
      if (!east) {
        if (e < bd) { best = q; bd = e; }
        if (!seen && e < hd) { hid = q; hd = e; }
      }
      if (allyC.length && clear(q)) {
        if (e < cbd) { cb = q; cbd = e; }
        if (!seen && e < chd) { ch = q; chd = e; }
      }
    }
  }
  };
  let nr = !K0102NR_OFF; pick();
  if (nr && !best && !cb) { nr = false; pick(); }
  if (ch) { best = ch; hid = ch; } else if (cb) { best = cb; hid = null; }
  // 12/20 02:45 UTC クラウド 田野の持ち主（act bot --mobile 描かず 0232 の743秒★『行き先があるのに20秒動かない兵』：新手の侍が屋敷の塀の向こう (143,-20) から行き先 (120,2) へ寄れず。
  //   POSLOG で新手の兵が (157,-15)・(177,-23)・(186,-70) を西へ歩いていた＝谷道に選んだ出所の組を、共通の隠し（spawn_hide.js）が武田の側の端の陣（東）へ移し、
  //   屋敷の塀の向こうから歩かせていた）→ 谷道の出所が今の画面に映らない所なら、そこに組む（k780PlacePop・popOk）。映る所しか無ければ前の通り（隠しに任せる）。?k1220wp=0 で前
  if (hid) best = hid;
  tanoWavePop = !!hid;
  if (best && rt._k780j) (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:谷(${best.x | 0},${best.z | 0})${hid ? '隠' : ''}${nr ? '遠' : ''}`);
  return best;
};
Object.defineProperty(tano, 'k780PlacePop', { configurable: true, get: () => tanoWavePop });
// 12/23 03:05 UTC クラウド 田野の持ち主（act bot --mobile 描かず 0246 の486〜494秒：逆寄せの六〜八波が兵の上限（250）で一人ずつしか立たず、
//   一人の波はすぐ『使い切り』に数えられ、八波を八秒で終えて 496秒で締めた。上限を埋めていたのは本人から二百m 後ろの谷道で持ち場に待つ滝川の後備え）
//   → 新手を組む時に空きが波の人数に足りなければ、本人から八十m より遠く画面に映らない『滝川の後備え』の名の無い徒の兵を退かせて（despawn・討ち取りに数えない）枠を空ける。
//   名のある将・旗・騎馬・斬り合う兵は外さない。?k1223wl=0 で前
const K1223WF_OFF = /[?&]k1223wf=0(&|$)/.test(globalThis.location?.search || '');
const K1223WL_OFF = /[?&]k1223wl=0(&|$)/.test(globalThis.location?.search || '');
tano.k780Live = (rt, live) => {
  const S = rt._k780j, P = rt.player?.u?.pos;
  if (K1223WL_OFF || !S || !P || !rt.army?.despawn) return live;
  // 本物の兵の上限は ?realcap（device_tier.js の REALCAP_Q・既定 150）。新手はそれを越えた分を名の無い兵から削られる（spawnSteps）ので、その上限で空きを見る
  let alive = 0; for (const u of rt.army.units) if (u.alive && !u.gone && !u.isPlayer) alive++;
  let want = (S.size || 14) - (Math.min(JIKAN.CAP, REALCAP_Q || Infinity) - alive - 2), freed = 0;
  if (want <= 0) return live;
  for (const g of rt.army.groups || []) {
    if (want <= 0) break;
    if (g.team !== (rt.player.u.team ?? 0) || !/後備え/.test(g.name || '') || !g.units || g.isPlayerSquad) continue;
    for (const u of [...g.units]) {
      if (want <= 0) break;
      if (!u.alive || u.gone || u.name || u.isPlayer || u.mounted || u.stdHeld || u.isStandard || u.keep || u.type === 'busho' || u.atk || (u.target && u.target.alive)) continue;
      if (!u.offscreen && (u.camD ?? 0) < 60) continue;
      if (Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 80) continue;
      try { rt.army.despawn(u); freed++; want--; } catch (e) { /* そのまま */ }
    }
  }
  // 12/23 06:00 UTC クラウド 田野の持ち主（act bot 0546 の388秒・0539 の576秒で締め：後備えを退かせ尽くした後の波が一人ずつ（送3〜7 が /1/）で、八波を二十秒で使い切り十二分に届かなかった）
  //   → 後備えで足りなければ、崩れて逃げる敵（続きの段の残り・逃）で本人から五十m より遠く画面の外の者を退かせる（落ち延びた事にする・討ち取りに数えない）。?k1223wf=0 で前
  if (want > 0 && !K1223WF_OFF) for (const u of [...rt.army.units]) {
    if (want <= 0) break;
    if (!u.alive || u.gone || u.isPlayer || u.name || u.type === 'busho' || u.isStruct || u.team === (rt.player.u.team ?? 0) || !(u.fleeing || u.group?.routed)) continue;
    if (u.offscreen === false || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 50) continue;
    try { rt.army.despawn(u); freed++; want--; } catch (e) { /* そのまま */ }
  }
  if (freed) (S.log || (S.log = [])).push(`${rt.t | 0}:後${freed}`);
  return live - freed;
};

// 12/19 20:15 UTC クラウド 田野の持ち主（関所 T=600 ✕ 点50：段6 の 305〜595秒（続きの段と逆寄せ）で百m の内の斬り合い 0・味方 70。
//   act bot --mobile 描かず 1952 の POSLOG：逆寄せ『取って返す新手』二十四人×四波が本人の十〜二十m に寄っても、波を討ったのは 0〜2 人。
//   味方の先手・後ろの手は屋敷の持ち場で hold のまま波へ寄らず、本人が一人で二十〜三十人に向き合って退く（息継ぎ）だけだった）。
//   → 大坂（osk780Ally）と同じく、波が本人の四十m 内へ来たら、本人の七十五m 内の味方の組（四人より多い・崩れていない・三組まで）を波の真ん中へ寄せて斬り合わせる。
//   波が済めば元の下知へ戻す。敵の数・強さ・出所は同じ。?k1219ta=0 で前
const K1219TA_OFF = /[?&]k1219ta=0(&|$)/.test(globalThis.location?.search || '');
const K1219TW = !/[?&]k1219tw=0(&|$)/.test(globalThis.location?.search || '');
const K1223TB_OFF = /[?&]k1223tb=0(&|$)/.test(globalThis.location?.search || '');
const TA_KEYS = ['order', 'dest', 'anchor', 'keepMoveOrder', 'aggro', 'seekRange', 'stay', 'fixed', 'noAI', 'path'];
function tanoWaveAllyBack(rt) {
  for (const g of rt.army?.groups || []) {
    if (!g._k1219ta) continue;
    const o = g._k1219ta; g._k1219ta = null;
    if (g.count && !g.routed) Object.assign(g, o);
  }
}
{ const wt0 = tano.k780WaveTick;
  tano.k780WaveTick = function (rt, W, dt) {
    wt0?.call(this, rt, W, dt);
    if (K1219TA_OFF) return;
    const me = rt.player?.u; if (!me?.alive || !W?.g?.count || W.g.routed) return;
    if ((W._taT ?? -9) > rt.t - 2) return; W._taT = rt.t;
    const c = W.g.center(); if (Math.hypot(c.x - me.pos.x, c.z - me.pos.z) > 40) return;
    // 12/19 22:45 UTC クラウド 田野の持ち主（act bot --mobile 描かず 2231 の659秒★★『行き先があるのに20秒動かない兵』：
    //   寄せた滝川の先手の槍が屋敷の塀の向こう (146,-18) から波の真ん中 (121,2) へ真っ直ぐ寄ろうとして塀に当たり止まった）
    //   → 波の真ん中との間に塀がある組は寄せない・寄せた後に塀が挟まった組は元の下知へ戻す。?k1219tw=0 で前
    const walled = (q) => { try { return !!rt.army?.wallBetween?.(q, me.team, c); } catch (e) { return false; } };
    if (K1219TW) for (const g of rt.army?.groups || []) {
      if (!g._k1219ta || !g.count || g.routed || !walled(g.center())) continue;
      const o = g._k1219ta; g._k1219ta = null; Object.assign(g, o);
      for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
    }
    // 12/23 03:10 UTC クラウド 田野の持ち主（act bot --mobile 描かず 0257 の526秒★★『隊が一点に重なって動かない』：寄せた『滝川の後ろの手』十三人が
    //   波の真ん中 (63,-13) の十二m 手前で attack のまま重なった＝波の兵は討たれて散り、真ん中の点だけが行き先に残った）
    //   → 寄せた組が波の真ん中の十m 内に着いて、組の十五m 内に波の兵が一人もいなければ元の下知へ戻す（波がまた寄れば次の見回りで寄せ直す）。?k1223tb=0 で前
    if (!K1223TB_OFF) for (const g of rt.army?.groups || []) {
      if (!g._k1219ta || !g.count || g.routed) continue;
      const q = g.center();
      if (Math.hypot(q.x - c.x, q.z - c.z) > 10) continue;
      if (W.g.units.some((u) => u.alive && !u.fleeing && Math.hypot(u.pos.x - q.x, u.pos.z - q.z) < 15)) continue;
      const o = g._k1219ta; g._k1219ta = null; Object.assign(g, o); g._k1223tb = rt.t;
      for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
    }
    let n = 0; const cand = [];
    for (const g of rt.army?.groups || []) {
      if (g.team !== me.team || g.routed || g.civ || !g.units) continue;
      if (g._k1219ta) { n++; continue; }
      if (!K1223TB_OFF && rt.t - (g._k1223tb ?? -99) < 8) continue;
      if (g.isPlayerSquad || (g.count || 0) <= 4) continue;
      const q = g.center(), d = Math.hypot(q.x - me.pos.x, q.z - me.pos.z);
      if (d < 75 && !(K1219TW && walled(q))) cand.push({ g, d });
    }
    cand.sort((a, b) => a.d - b.d);
    for (const { g } of cand) {
      if (n >= 3) break;
      const o = {}; for (const k of TA_KEYS) o[k] = g[k];
      g._k1219ta = o; n++;
      for (const u of g.units) { u.moveTo = null; u.aiT = 0; }
    }
    for (const g of rt.army?.groups || []) {
      if (!g._k1219ta || !g.count || g.routed) continue;
      g.order = 'attack'; g.dest = null; g.path = null; g.anchor = { x: c.x, z: c.z }; g.keepMoveOrder = false; g.stay = false; g.fixed = false; g.noAI = false; g.aggro = 25; g.seekRange = 40;
    }
  };
  const rs0 = tano.k780Resume;
  tano.k780Resume = function (rt, ...a) { if (!K1219TA_OFF) tanoWaveAllyBack(rt); return rs0.call(this, rt, ...a); };
}

// 12/23 05:50 UTC クラウド 田野の持ち主（act bot --mobile 描かず 0539-2 の602秒 ★★『滝川の後備え 12 一』二十人が (-98,21) で attack・行き先無・重なり17組・省いた考え19）：
//   本人が屋敷（x 百余り）に居る時、二百m 後ろの谷道に残った後備えは画面に映らず斬り合いもしないのに、省いた考えで一点に寄っては散らされるのを一月繰り返していた（上の散らし・構えの手が十余り）。
//   → 本人が鳥居畑より先（x 六十より東）に居る間は、本人から百七十m より遠く画面の外の『後備え』の名の無い徒の兵を一秒に八人まで退かせる
//   （逆寄せの枠空け k780Live と同じ despawn・討ち取りに数えない。名のある将・旗・騎馬・斬り合う兵は残す。重さも軽くなる）。?k1223rf=0 で前
const K1223RF_OFF = /[?&]k1223rf=0(&|$)/.test(globalThis.location?.search || '');
// 12/23 14:45 UTC クラウド 田野の持ち主（act bot --mobile 1434 の642秒 ★★『滝川の後備え 14 二』五人 move・行き先無・重なり3組 (-174,-32)・671秒 ★『11 一』の足軽が (-135,27) で二十秒速0・近い敵28m逃）：
//   上の退かせは『的を持つ兵』を全部外していたので、二十m 余り先の逃げる敵を的にしたまま届かない遠い後備えが残って重なった
//   → 的が逃げている・十二m より遠い兵は斬り合いと見ず退かせる（?k1223rt=0 で前）
const K1223RT_OFF = /[?&]k1223rt=0(&|$)/.test(globalThis.location?.search || '');
function tanoRearFar(rt, dt, r) {
    const F = rt.flags, P = rt.player?.u?.pos;
    //   05:58 同じ持ち主（act bot 0547 の411秒 ★★：続きの段で本人が谷道へ引き返す（x 十前後）ので x 六十の門では効かず、同じ組が (-87,22)・本人から百五m で重なった）
    //   → 門は「屋敷の段（tano）か続きの段に入った後」、遠さは百m に替える
    //   12/24 10:55 同じ持ち主（act bot --mobile 1040 の562秒 ★★『滝川の後備え 14 二』十二人 attack・行き先無・重なり8組 (-175,-33)・段 end）：
    //   勝った後の結末（F.ending）は門の外で、谷道の奥に残った後備えが重なった → 結末の間も同じく退かせる（?k1224re=0 で前）
    const late = F.k652m === 'on' || F.k652m === 'done' || F.dp?.cur?.s?.phase === 'tano' || (F.ending && !/[?&]k1224re=0(&|$)/.test(globalThis.location?.search || ''));
    if (K1223RF_OFF || !P || !late || !rt.army?.despawn || (F._tanoRfT = (F._tanoRfT || 0) - dt) > 0) return r;
    F._tanoRfT = 1;
    let left = 8;
    for (const g of rt.army.groups || []) {
      if (left <= 0) break;
      if (!g || g.team !== (rt.player.u.team ?? 0) || g.isPlayerSquad || !g.units || !/後備え/.test(g.name || '')) continue;
      for (const u of [...g.units]) {
        if (left <= 0) break;
        if (!u.alive || u.gone || u.name || u.isPlayer || u.mounted || u.stdHeld || u.isStandard || u.keep || u.type === 'busho' || u.atk || (u.target && u.target.alive && (K1223RT_OFF || (!u.target.fleeing && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 12))))) continue;
        if (u.offscreen === false || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 100) continue;
        try { rt.army.despawn(u); left--; F._tanoRfN = (F._tanoRfN || 0) + 1; } catch (e) { /* そのまま */ }
      }
    }
    return r;
}
{ const up0 = tano.update;
  tano.update = function (rt, dt, ...a) { return tanoRearFar(rt, dt, up0.call(this, rt, dt, ...a)); };
  // 06:12 同じ持ち主（act bot 0605 の445秒：逆寄せの間は戦の update が止まる（jikanFrozen）ので、同じ 12 一 が本人から百三十m の (-113,26) で二十秒止まった）→ 逆寄せの見回りからも呼ぶ
  const wt1 = tano.k780WaveTick;
  tano.k780WaveTick = function (rt, W, dt, ...a) { const r = wt1?.call(this, rt, W, dt, ...a); return tanoRearFar(rt, dt || 0.016, r); };
}
// 12/26 02:55 UTC クラウド 田野の持ち主（K1497「易しすぎにしない」・act bot --mobile 描かず 0244・0250 の逆寄せ：七波のうち五波で『〜の侍大将』を
//   出所の谷道に控える滝川の後備え・後ろの手が先に斬り（POSLOG_X：652秒 W2 の将は湧いて一秒で死・728秒 W4 の将 hp20 の的は後備え）、波は崩れて西へ逃げ、
//   本人は二百二十秒で討ち六〜十・逃げる波を追って谷道を百m 西へ戻っていた＝「侍大将を討て」が本人の手で済まない）
//   → 波の侍大将が生きている間、本人が将の六m より遠い時に将が受けた傷は戻す（味方の刃では討たれず、将は本人が着いて討つ）。
//   組の他の兵は今まで通り味方も斬れる（初めに組ごと六倍固くした試し 0300-2 は、波が崩れず二つ重なって本人が十七人に囲まれ討0 だったので将だけにした）。
//   人数・湧き・出所・強さ（本人への）・波の数と刻は同じ・?k1226wl=0 で前
{ const K1226WL_OFF = /[?&]k1226wl=0(&|$)/.test(globalThis.location?.search || '');
  const K1226LS_OFF = /[?&]k1226ls=0(&|$)/.test(globalThis.location?.search || '');
  const wt2 = tano.k780WaveTick;
  tano.k780WaveTick = function (rt, W, dt, ...a) {
    const r = wt2?.call(this, rt, W, dt, ...a);
    const L = W?.lead, me = rt.player?.u;
    if (!K1226WL_OFF && L && L.alive && !W.leadDown && me?.alive) {
      if (W._lhp === undefined) W._lhp = L.hp;
      if (Math.hypot(L.pos.x - me.pos.x, L.pos.z - me.pos.z) > 6) { if (L.hp < W._lhp) L.hp = W._lhp; }
      else W._lhp = L.hp;
    }
    // 12/26 07:55 UTC クラウド 田野の持ち主（act bot --mobile 0558 の531秒 ★★：波の侍大将（騎馬）が谷道の北の斜面 (-28,59) で行き先 (45,0) を前に二十秒速0。
    //   波は将が討たれるまで締まらず、上の守りで味方にも討たれないので、斜面に掛かった将が波ごと止めていた）
    //   → 将が本人から四十m より遠く、今の画面に映らない所で八秒〇・五m も動かなければ、将と本人の間の谷道（ROAD）の上で画面に映らない歩ける所へ移す
    //   （消さない・映っている将は動かさない・兵の数と強さは同じ）。?k1226ls=0 で前
    if (!K1226LS_OFF && L && L.alive && !L.gone && me?.alive && L.pos) {
      const d = Math.hypot(L.pos.x - me.pos.x, L.pos.z - me.pos.z);
      const st = W._lst || (W._lst = { x: L.pos.x, z: L.pos.z, t: 0 });
      if (Math.hypot(L.pos.x - st.x, L.pos.z - st.z) > 0.5 || d <= 40) { st.x = L.pos.x; st.z = L.pos.z; st.t = 0; }
      else if ((st.t += (dt || 0.016)) > 8 && !tanoSeen(rt, L.pos)) {
        st.t = 0;
        let best = null, bd = 1e9;
        for (let i = 0; i < ROAD.length - 1; i++) {
          const [ax, az] = ROAD[i], [bx, bz] = ROAD[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 5);
          for (let k = 0; k <= n; k++) {
            const q = { x: ax + (bx - ax) * k / n, z: az + (bz - az) * k / n };
            const dq = Math.hypot(q.x - me.pos.x, q.z - me.pos.z);
            if (dq < 25 || dq > 60 || rt.world?.walkable?.(q.x, q.z) === false || tanoSeen(rt, q)) continue;
            const e = Math.hypot(q.x - L.pos.x, q.z - L.pos.z);
            if (e < bd) { best = q; bd = e; }
          }
        }
        if (best) {
          L.pos.x = best.x; L.pos.z = best.z;
          if (rt.world?.heightAt) L.pos.y = rt.world.heightAt(best.x, best.z);
          L.moveTo = { x: me.pos.x, z: me.pos.z };
          // 12/26 13:40 UTC クラウド 田野の持ち主（act bot 1320 の★「兵が一息で飛んだ」＝この映らない所の将移）：意図した移しの印を立てる（audit が一コマで外す・?k1226ls=0 で前）
          L.warpedOnce = true;
          st.x = best.x; st.z = best.z;
          if (rt._k780j) (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:将移(${best.x | 0},${best.z | 0})`);
        }
      }
    }
    return r;
  };
}

// 12/26 08:10 UTC クラウド 田野の持ち主（K1497「易しすぎにしない」。act bot --mobile 描かず 0805 の POSLOG_X：逆寄せ三波の間、
//   波の兵十人が本人の一・六m まで寄っても本人の命は 110/110 のまま一度も減らず（共通の k781solo で波は本人に的を付けず、近い味方と斬り合う）、
//   本人は侍大将のピンへ走り回るだけで波の討ちは一波 0〜1）
//   → 波の兵のうち本人の七m 内にいる三人までは本人を的にする（一・五秒ごと・寄せる先と組の動きは共通のまま・残りは味方と斬り合う）。
//   人数・湧き・出所・強さ・波の数と刻・出し入れ・描く物は触らない（命の二割の下限と締めは共通のまま）・?k1226tw=0 で前
{ const K1226TW_OFF = /[?&]k1226tw=0(&|$)/.test(globalThis.location?.search || '');
  const wt3 = tano.k780WaveTick;
  tano.k780WaveTick = function (rt, W, dt, ...a) {
    const r = wt3?.call(this, rt, W, dt, ...a);
    const me = rt.player?.u;
    if (K1226TW_OFF || !W?.g || W.g.routed || !me?.alive || (W._twT ?? -9) > rt.t - 1.5) return r;
    W._twT = rt.t;
    let on = 0; const near = [];
    for (const u of W.g.units) {
      if (!u.alive || u.fleeing || u.surrender) continue;
      const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
      if (d > 7) continue;
      if (u.target === me) on++; else near.push([d, u]);
    }
    near.sort((x, y) => x[0] - y[0]);
    for (const [, u] of near) { if (on >= 3) break; u.target = me; on++; }
    return r;
  };
}

// 12/26 10:15 UTC クラウド 田野の持ち主（K1497「易しすぎにしない」・act bot --mobile 0928『ちょっと簡単すぎ・もっと強い奴と斬り合いたい』：
//   逆寄せ五波の侍大将は、本人がピンへ駆けて着くと周りの兵を斬らずに将だけを討って波が締まる（波の組の討ちは五波とも 0・本人の討ちは一波 0〜1））
//   → 波の侍大将は、その波の兵が三人倒れるまで（または波の始めから四十秒たつまで）本人の刃に固い（受けた傷の六割を戻す＝二・五倍固い）。
//   将は無敵にせず、斬れば少しずつ減る。四十秒の打ち切りで波は止まらない。人数・湧き・出所・波の数と刻・出し入れ・描く物は触らない・?k1226wy=0 で前
{ const K1226WY_OFF = /[?&]k1226wy=0(&|$)/.test(globalThis.location?.search || '');
  const K1226DW_OFF = /[?&]k1226dw=0(&|$)/.test(globalThis.location?.search || '');
  const wt4 = tano.k780WaveTick;
  tano.k780WaveTick = function (rt, W, dt, ...a) {
    const r = wt4?.call(this, rt, W, dt, ...a);
    const L = W?.lead;
    if (K1226WY_OFF || !L || !L.alive || W.leadDown || !W.g) return r;
    if (W._wyT0 === undefined) { W._wyT0 = rt.t; W._wyHp = L.hp; }
    let down = 0;
    for (const u of W.g.units) if (u !== L && (!u.alive || u.fleeing || u.surrender)) down++;
    // 12/26 15:25 UTC 同（act bot 1515・1517：七波のうち五波が将だけ討たれて二十〜三十秒で締まり〔了将〕、波の組の本人の討ち 0〜2）
    //   → 固さを二・五倍から四倍に、打ち切りを四十秒から六十秒に（?k1226dw=0 で前）
    const dw = !K1226DW_OFF;
    if (down < 3 && rt.t - W._wyT0 < (dw ? 60 : 40)) {
      if (L.hp < W._wyHp) L.hp = Math.max(L.hp, W._wyHp - (W._wyHp - L.hp) * (dw ? 0.25 : 0.4));
    }
    W._wyHp = L.hp;
    return r;
  };
}

// 12/23 07:30 UTC クラウド 田野の持ち主（act bot --mobile 0612-2 の509秒 ★★『土屋の兵』が北の斜面 (-58,-30) で行き先 (-55,-5) を前に二十秒速0）：
//   逆寄せの間は戦の update が止まる（jikanFrozen）ので、続きの段の止まりの見張り（八秒動かなければ寄せる）が回らず、前の段の残りの敵が斜面に置き去りになった
//   → 逆寄せの間（毎コマ回る k780HoldTick）、今の波の組の外の敵で、本人から四十m より遠く画面の外・名の無い徒の兵が八秒〇・五m も動かなければ退かせる
//   （落ち延びた事にする・討ち取りに数えない。wf の逃げる敵の退かせと同じ despawn。名のある将・旗・騎馬は残す）。?k1223ws=0 で前
const K1223WS_OFF = /[?&]k1223ws=0(&|$)/.test(globalThis.location?.search || '');
function tanoWaveStuck(rt, dt) {
  const S = rt._k780j, P = rt.player?.u?.pos, F = rt.flags;
  if (K1223WS_OFF || !S || !P || !rt.army?.despawn || (F._tanoWsT = (F._tanoWsT || 0) - dt) > 0) return;
  F._tanoWsT = 1;
  const me = rt.player.u.team ?? 0, wg = S.wave?.g;
  for (const u of [...rt.army.units]) {
    if (!u.alive || u.gone || u.isPlayer || u.team === me || u.name || u.type === 'busho' || u.isStruct || u.mounted || u.stdHeld || u.isStandard || u.keep || u.civ || u.mustLive || u.invuln) continue;
    if (/新手/.test(u.group?.name || '') || (wg && u.group === wg) || (Array.isArray(wg) && wg.includes(u.group)) || u.group?._k780Wave) { u._tanoWs = null; continue; }
    const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z), s = u._tanoWs;
    if (u.offscreen === false || d < 40 || !s || Math.hypot(u.pos.x - s.x, u.pos.z - s.z) > 0.5) { u._tanoWs = { x: u.pos.x, z: u.pos.z, t: rt.t }; continue; }
    if (rt.t - s.t < 8) continue;
    try { rt.army.despawn(u); F._tanoWsN = (F._tanoWsN || 0) + 1; } catch (e) { /* そのまま */ }
  }
}
{ const ht0 = tano.k780HoldTick;
  tano.k780HoldTick = function (rt, dt, ...a) { const r = ht0?.call(this, rt, dt, ...a); if (jikanFrozen(rt)) tanoWaveStuck(rt, dt); return r; };
}

// 12/23 07:40 UTC クラウド 田野の持ち主（act bot --mobile 0725-3 の239秒 ★★四回『田野の柵を守る侍』の足軽が (146,-18) で行き先 (101,-19) を前に二十秒速0・間に塀）：
//   柵の守りの組（F.defenders）の兵が東の川岸の隅（11/28 に先手が詰まったのと同じ (146,-18)）へ追って出て、戻る道が柵と岸で塞がれていた。
//   止まりの見張り（続きの段と屋敷の段だけ）の外の段だった → どの段でも、守りの組の名の無い兵が本人から四十m より遠く画面の外で十秒〇・五m も動かなければ、
//   その組の持ち場（anchor）の歩ける所へ戻す（画面の外で置き直すだけ・人数と強さは変えない）。?k1223gh=0 で前
const K1223GH_OFF = /[?&]k1223gh=0(&|$)/.test(globalThis.location?.search || '');
const K1223GS_OFF = /[?&]k1223gs=0(&|$)/.test(globalThis.location?.search || '');
const K1224WG_OFF = /[?&]k1224wg=0(&|$)/.test(globalThis.location?.search || '');
const K1225WA_OFF = /[?&]k1225wa=0(&|$)/.test(globalThis.location?.search || '');
const K1225NV_OFF = /[?&]k1225nv=0(&|$)/.test(globalThis.location?.search || '');
function tanoGuardHome(rt, dt) {
  const F = rt.flags, P = rt.player?.u?.pos, W = rt.world;
  if (K1223GH_OFF || !P || !W || rt.over || !Array.isArray(F.defenders) || (F._tanoGhT = (F._tanoGhT || 0) - dt) > 0) return;
  F._tanoGhT = 1;
  // 12/24 22:50 UTC クラウド 田野の持ち主（act bot --mobile 2236-2 の608秒 ★『取って返す新手』の足軽が同じ東の川岸の隅 (146,-18) で行き先 (101,-19) を前に二十秒速0・間に塀・
  //   本人は屋敷の庭 (109,1) で八十秒待ち討ち0）：逆寄せの新手も守りと同じ隅に詰まる → 六十秒過ぎ、新手の兵も同じ見張りに入れ、本人から三十m の歩ける所へ寄せる（?k1224wg=0 で前）
  let list = F.defenders;
  // 12/25 06:50 UTC クラウド 田野の持ち主（act bot --mobile 0635-2 の780秒 ★『名なし』味方の侍が同じ東の川岸の隅 (146,-18) で行き先 (101,-18) を前に二十秒速0・間に塀・近い味方35m）：
  //   k1225ac（名の無い味方の三十m 内）の外の隅の味方 → 六十秒過ぎ、本人の組でない味方の名の無い兵も、東の川岸の隅（x138 より東・z-10 より北）に居る者だけ同じ見張りに入れる（?k1225wa=0 で前）
  const WA = !K1224WG_OFF && !K1225WA_OFF && rt.t >= 60, pg = rt.player?.u?.group, inC = (u) => u.pos.x >= 138 && u.pos.z <= -10;
  if (!K1224WG_OFF && rt.t >= 60 && rt.army?.groups) { list = F.defenders.slice(); for (const g of rt.army.groups) if (g && ((g.team === 1 && g.name === '取って返す新手') || (WA && g.team === 0 && g !== pg && g.units?.some((u) => u.alive && !u.name && inC(u)))) && !list.includes(g)) list.push(g); }
  for (const g of list) {
    const wa = WA && g?.team === 0 && !F.defenders.includes(g);
    const wv = (g.name === '取って返す新手' || wa) && !F.defenders.includes(g);
    if (!g?.units || !g.count || g.routed || (!g.anchor && !wv)) continue;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.name || u.type === 'busho' || u.fleeing || (wa && !inC(u))) continue;
      const s = u._tanoGh, d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
      // 12/23 18:10 同じ（act bot 1750 の131秒 ★★ 柵の口に着いて六秒なにも起きない・★ 守りの足軽が (146,-18) で二十秒速0）：
      //   本人が柵の口（持ち場の三十m 内）に居ると画面に映り・持ち場へも置けず、隅の兵が残って段が進まなかった
      //   → 四十五m より遠ければ画面に映っていても十六秒で動かす。持ち場が本人に近い時は、本人から三十m の歩ける所（間に柵・屋敷の無い所）へ置く。?k1223gs=0 で前
      //   12/24 03:05 UTC：始めの寄りの間（六十秒まで）にこれを当てると、画面に映る兵を本人の三十m へ寄せて重さの帳の測り（始めの四十秒）の描く回数が五割増えた
      //   （?k1223gs=0 で 164／当てると 258）→ 守りが柵の口で詰まるのは百秒過ぎ（1750 の131秒）なので、六十秒を過ぎてからだけ当てる
      // 12/25 10:40 UTC クラウド 田野の持ち主（CLAUDE.md の全アカウントの一番の禁止・kaito 12/25「映っている兵が消えるのは一切禁止」）：
      //   上の四十五m より遠い兵を画面に映っていても動かす形は、映っている兵がその場から消えて本人の三十m に現れる＝禁止の形 → 画面に映っている兵は動かさない（?k1225nv=0 で前）
      const gs = !K1223GS_OFF && d >= 45 && rt.t >= 60 && (K1225NV_OFF || u.offscreen !== false);
      if ((u.offscreen === false && !gs) || d < 40 || (wv ? !(rt.army.wallBetween && rt.army.wallBetween(u.pos, -1, P)) : Math.hypot(u.pos.x - g.anchor.x, u.pos.z - g.anchor.z) < 6) || !s || Math.hypot(u.pos.x - s.x, u.pos.z - s.z) > 0.5) { u._tanoGh = { x: u.pos.x, z: u.pos.z, t: rt.t }; continue; }
      if (rt.t - s.t < (u.offscreen === false ? 16 : 10)) continue;
      u._tanoGh = null;
      if (!K1223GS_OFF && rt.t >= 60 && (wv || Math.hypot(g.anchor.x - P.x, g.anchor.z - P.z) < 32)) {
        const a0 = Math.atan2(u.pos.z - P.z, u.pos.x - P.x);
        for (const da of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.2, -2.2, Math.PI]) {
          const tx = P.x + Math.cos(a0 + da) * 30, tz = P.z + Math.sin(a0 + da) * 30, h = W.heightAt(tx, tz);
          if (Math.abs(h - P.y) > 6 || (W.walkable && W.walkable(tx, tz, h) === false) || crossesCurtain({ x: tx, z: tz }, P) || crossesHouse({ x: tx, z: tz }, P)) continue;
          u.pos.x = tx; u.pos.z = tz; u.pos.y = h; u._cpx = undefined; u.warpedOnce = true; u.jamT = 0; u.jammed = false; u.moveTo = null; u.target = null; u.aiT = 0;
          if (u.mesh) u.mesh.position.copy(u.pos);
          F._tanoGsN = (F._tanoGsN || 0) + 1;
          break;
        }
        continue;
      }
      for (const [ox, oz] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [3, 3], [-3, -3], [3, -3], [-3, 3]]) {
        const tx = g.anchor.x + ox + (Math.random() - 0.5), tz = g.anchor.z + oz + (Math.random() - 0.5), h = W.heightAt(tx, tz);
        if (W.walkable && W.walkable(tx, tz, h) === false) continue;
        if (Math.hypot(tx - P.x, tz - P.z) < 30) break;   // 本人の目の前には置かない
        u.pos.x = tx; u.pos.z = tz; u.pos.y = h; u._cpx = undefined; u.warpedOnce = true; u.jamT = 0; u.jammed = false; u.moveTo = null; u.target = null; u.aiT = 0;
        if (u.mesh) u.mesh.position.copy(u.pos);
        F._tanoGhN = (F._tanoGhN || 0) + 1;
        break;
      }
    }
  }
}
{ const up1 = tano.update;
  tano.update = function (rt, dt, ...a) { const r = up1.call(this, rt, dt, ...a); tanoGuardHome(rt, dt); return r; };
}
// 12/23 14:40 UTC クラウド 田野の持ち主：act bot の跡（最後の四十秒）に、本人に一番近い敵の所・高さの差・組の下知・態を足す（麟岳の段で本人が四十秒突き続けて〔失〕の調べ。bot の時だけ・三秒に一度）
tano.botDbg = (rt) => { try { const P = rt.player?.u; if (!P) return ''; let b = null, bd = 1e9, n = 0;
  for (const o of rt.army?.units || NO_FOES) { if (o.team !== 1 || !o.alive || o.gone || o.dying || o.isStruct) continue; const d = Math.hypot(o.pos.x - P.pos.x, o.pos.z - P.pos.z); if (d < 30) n++; if (d < bd) { bd = d; b = o; } }
  if (!b) return 'E無'; const g = b.group;
  return `E${b.pos.x.toFixed(0)},${b.pos.z.toFixed(0)}d${bd.toFixed(0)}h${(b.pos.y - P.pos.y).toFixed(1)}n${n}${(g?.order || '?').slice(0, 3)}${b.state ? (b.state + '').slice(0, 4) : ''}${g?.name ? '〈' + g.name.slice(0, 6) + '〉' : ''}`; } catch (e) { return 'dbg ' + e.message; } };
// 12/23 22:50 UTC クラウド 田野の持ち主（act bot --mobile 1803 の408秒〔失〕・1424・0725 と同じ型）：続きの段（土屋の兵の段）で本人が (-10,-3) に立ち、
//   前の段の崩れた『側近の組』『側近の鉄砲組』が十二〜二十三m の所を逃げ回り（fle・高さの差二m 内）、四十秒どれも討てず段の上限で『持ち場の務めを果たせず』。
//   崩れた敵が本人の目の前を逃げ回るだけで斬り合いにならず、追っても届かない（人でも同じ所で詰まる）。田野では勝頼の近習・側近は逃げ場を失い最後まで斬り合った（『信長公記』巻十五）
//   → 続きの段の間、今の段の組でない崩れた敵の組で、本人の二十五m 内に十秒（合わせて）居続けた組は、逃げ場を失って取って返し本人へ斬り掛かる
//   （崩れを解き・崩れない組にし・下知を attack・的は本人。消さないので『敵が消える』K1390 にならない。数・強さは同じ）。?k1223fr=0 で前
const K1223FR_OFF = /[?&]k1223fr=0(&|$)/.test(globalThis.location?.search || '');
const K1224CF_OFF = /[?&]k1224cf=0(&|$)/.test(globalThis.location?.search || '');
const K1226FR_OFF = /[?&]k1226fr=0(&|$)/.test(globalThis.location?.search || '');
function tanoFleeTurn(rt, dt) {
  const F = rt.flags, me = rt.player?.u, C = F.dp?.cur;
  if (K1223FR_OFF || !me?.alive || rt.over || !C || C.s?.kind !== 'fight' || (F._tanoFrT = (F._tanoFrT || 0) - dt) > 0) return;
  F._tanoFrT = 0.5;
  const cur = new Set(C.groups || []), P = me.pos;
  for (const g of rt.army?.groups || []) {
    // 12/24 23:40 UTC クラウド 田野の持ち主（act bot --mobile 2255 の325秒〔失〕・2248・2248-2 も同じ型）：今の段の組（『信勝の近習』『信勝の旗本』）が
    //   寄せて来た所で下知 flee になり、本人の九m 先を素通りして五十m 先まで逃げ、段の上限六十秒で『持ち場の務めを果たせず』。今の段の組はこの手から外していた。
    //   → 今の段の組も、崩れ・逃げになったら（本人との高さの差 四m 内なら遠さは問わず）すぐ取って返させる（待ち〇秒）。?k1224cf=0 で前
    const curG = cur.has(g);
    // 12/26 15:30 UTC 同（act bot 1523 の748秒〔失〕『秋山の組』の段：前の段の『小原の組』が一度取って返した後にまた崩れ、本人の一m 先を四十秒逃げ回って討てず）
    //   → 取って返して十五秒たった組は、また崩れたらもう一度取って返す（?k1226fr=0 で前）
    if (!g || g.team === me.team || g.civ || g.noAI || !g.units || (curG && K1224CF_OFF) || (g._tanoFr && !curG && (K1226FR_OFF || rt.t - g._tanoFr < 15))) continue;
    const arm = g.units.filter((u) => u.alive && !u.gone && !u.mounted && !u.downed && !u.woundOut && !u.isStruct && !u.civ && u.wpn && !u.dropped && u.wpnKind !== 'none');
    if (!arm.length || !(g.routed || g.order === 'flee' || arm.some((u) => u.fleeing))) { g._tanoFrN = 0; continue; }
    if (!curG && !arm.some((u) => Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 25 && Math.abs(u.pos.y - P.y) < 4)) continue;   // 今の段の組は遠さ・高さを問わない（2349 の372秒：旗本が百m 先・高さ五m で逃げ続けた）
    if (!curG && (g._tanoFrN = (g._tanoFrN || 0) + 0.5) < 10) continue;
    g._tanoFr = rt.t; g.routed = false; g.rallied = true; g._routAt = undefined; g.wavered = false; g.marching = false; g.noRout = true;
    g.morale = Math.max(g.morale || 0, 60);
    g.order = 'attack'; g.dest = null; g.path = null; g.anchor = { x: P.x, z: P.z }; g.keepMoveOrder = false; g.stay = false; g.fixed = false; g.aggro = 30; g.seekRange = 40;
    for (const u of arm) { u.fleeing = false; u.routIn = undefined; u.moraleFleeDir = null; u.fright = 0; u.backUntil = 0; u.confused = 0; u.atk = null; u.moveTo = null; u.target = me; u.aiT = 0.2 + Math.random() * 0.6; }
    F._tanoFrC = (F._tanoFrC || 0) + 1;
  }
}
{ const up2 = tano.update;
  tano.update = function (rt, dt, ...a) { const r = up2.call(this, rt, dt, ...a); tanoFleeTurn(rt, dt); return r; };
  const ht1 = tano.k780HoldTick;
  tano.k780HoldTick = function (rt, dt, ...a) { const r = ht1?.call(this, rt, dt, ...a); if (jikanFrozen(rt)) tanoFleeTurn(rt, dt); return r; };
}

// 12/23 17:50 UTC クラウド 田野の持ち主（act bot --mobile 1700 の2080秒〔失〕：続きの段の『小原の組』が谷から山の斜面を登り (-58,-83)・本人との高さの差 +59 の届かない所へ行き、段が千秒余り終わらなかった。1424 の麟岳の段の四十秒立ち尽くしも同じ型）：
//   → 屋敷の段・続きの段の間（逆寄せで戦の update が止まる間も k780HoldTick から）、敵の名の無い兵が本人との高さの差 十m を超え・谷道から三十m より外・本人から二十五m より遠く画面の外にいて、
//   持ち場（組の anchor）からも十五m より離れていれば、本人の三十〜五十m 先の谷道の歩ける所へ置き直す（画面の外で置き直すだけ・人数と強さは変えない）。
//   同じ兵が三度上がったら退かせる（despawn・討ち取りに数えない）。崖の上に持ち場を持つ組（持ち場の十五m 内）はそのまま。?k1223hi=0 で前
const K1223HI_OFF = /[?&]k1223hi=0(&|$)/.test(globalThis.location?.search || '');
const TANO_ROAD_PTS = (() => { const a = [];
  for (let i = 1; i < ROAD.length; i++) { const [ax, az] = ROAD[i - 1], [bx, bz] = ROAD[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 4);
    for (let k = 0; k < n; k++) a.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); }
  return a; })();
function tanoHighBack(rt, dt) {
  const F = rt.flags, Pu = rt.player?.u, W = rt.world;
  if (K1223HI_OFF || !Pu?.alive || !W?.heightAt || rt.over || (F._tanoHiT = (F._tanoHiT || 0) - dt) > 0) return;
  F._tanoHiT = 1;
  const late = F.k652m === 'on' || F.k652m === 'done' || F.dp?.cur?.s?.phase === 'tano';
  if (!late) return;
  const P = Pu.pos, me = Pu.team ?? 0;
  let spot = null;
  for (const u of rt.army?.units || NO_FOES) {
    if (!u.alive || u.gone || u.dying || u.isPlayer || u.team === me || u.name || u.type === 'busho' || u.isStruct || u.mounted || u.stdHeld || u.isStandard || u.keep || u.civ || u.mustLive || u.invuln || u.atk) continue;
    if (u.offscreen === false || u.pos.y - P.y < 10 || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 25 || roadDistance(u.pos.x, u.pos.z) < 30) continue;
    const a = u.group?.anchor; if (a && Math.hypot(u.pos.x - a.x, u.pos.z - a.z) < 15) continue;
    if ((u._tanoHiN = (u._tanoHiN || 0) + 1) > 3 && rt.army.despawn) { try { rt.army.despawn(u); F._tanoHiD = (F._tanoHiD || 0) + 1; } catch (e) { /* そのまま */ } continue; }
    if (spot === null) {   // 本人の三十〜五十m 先の谷道で、兵に一番近い歩ける所（高さの差 八m 内）
      spot = false; let bd = 1e9;
      for (const [x, z] of TANO_ROAD_PTS) { const dp = Math.hypot(x - P.x, z - P.z); if (dp < 30 || dp > 50) continue;
        const h = W.heightAt(x, z); if (Math.abs(h - P.y) > 8 || (W.walkable && W.walkable(x, z, h) === false)) continue;
        const du = Math.hypot(x - u.pos.x, z - u.pos.z); if (du < bd) { bd = du; spot = { x, z, h }; } }
    }
    if (!spot) return;
    const tx = spot.x + (Math.random() - 0.5) * 3, tz = spot.z + (Math.random() - 0.5) * 3;
    // 12/24 15:20 UTC クラウド 田野の持ち主（act bot --mobile 1503 の145秒・1503-3 の219秒 ★★『兵が一息で飛んだ』＝ここと上の守りの置き直し（4284・4295）が warpedOnce を付けず、置き直しを飛びと数えていた）→ 三か所に warpedOnce を付けた
    u.pos.x = tx; u.pos.z = tz; u.pos.y = W.heightAt(tx, tz); u._cpx = undefined; u.warpedOnce = true; u.jamT = 0; u.jammed = false; u.moveTo = null; u.target = null; u.aiT = 0;
    if (u.mesh) u.mesh.position.copy(u.pos);
    F._tanoHiN = (F._tanoHiN || 0) + 1;
  }
}
{ const up2 = tano.update;
  tano.update = function (rt, dt, ...a) { const r = up2.call(this, rt, dt, ...a); tanoHighBack(rt, dt); return r; };
  const ht1 = tano.k780HoldTick;
  tano.k780HoldTick = function (rt, dt, ...a) { const r = ht1?.call(this, rt, dt, ...a); if (jikanFrozen(rt)) tanoHighBack(rt, dt); return r; };
}
// 12/25 10:50 UTC クラウド 田野の持ち主（act bot --mobile 0858 の368秒〔失〕『麟岳和尚』の段・1031-2 の POSLOG）：続きの段の後の寄せ（寺の者・信勝の旗本・藪の武田勢）が、
//   谷道は見通しが良く本人の周り七十六m に見えない所が無いので、共通の遠い出所（K153F・本人の九十五〜百八十五m 先）へ回り、屋敷の奥 (122〜149,-4〜-39) に湧いた。
//   本人は谷の西 (-33〜27) に居て百十〜百七十m 離れ、寺の者二人は屋敷の奥で止まり、四十秒寄れず段の上限で『持ち場の務めを果たせず』。
//   → 鳥取・沢山・小牧と同じ hideLevel（高さの差四m 内・三十六m 内の見えない所。無ければ元の出所を見えなくなるまで最長十秒待って立てる）。?k1225thl=0 で前
if (MORE2?.tano && !/[?&]k1225thl=0(&|$)/.test(globalThis.location?.search || '')) { MORE2.tano.hideLevel = true; MORE2.tano.waitMax = 10; }
// 12/25 11:00 UTC クラウド 田野の持ち主（同じ 0858 の〔失〕の続き・1039 の POSLOG）：共通の出所の移し（spawn_hide：見える所に立った組を陣・端の群れから歩かせる）で、
//   続きの段の組が屋敷の陣 (120〜178,-27〜3) や谷の西の端から百〜百五十m 歩くことになり、屋敷の柵に掛かると段の上限六十秒の内に着かない。
//   → 続きの段が二十秒過ぎても、今の段の組が全員本人から九十m より遠く・画面に一人も映らないまま八秒続けば、本人の四十〜五十五m 先の谷道の
//   画面に映らない歩ける所へ組ごと置き直し、本人へ寄せる（一組一度だけ・人数と強さは同じ・消さない＝K1390 に当たらない）。?k1225tfp=0 で前
const K1225TFP_OFF = /[?&]k1225tfp=0(&|$)/.test(globalThis.location?.search || '');
const K1225TFW_OFF = /[?&]k1225tfw=0(&|$)/.test(globalThis.location?.search || '');
const K1225YP_OFF = /[?&]k1225yp=0(&|$)/.test(globalThis.location?.search || '');
function tanoFarWalk(rt, g, al, me) {
  const P = me.pos, H = g._hideWalk;
  if (H) { g.order = H.keep.order; g.dest = H.keep.dest; g.path = H.keep.path; g.onArrive = H.keep.onArrive; g._hideWalk = null; g._hideD = null; }
  g.order = 'attack'; g.dest = null; g.path = null; g.anchor = { x: P.x, z: P.z }; g.stay = false; g.fixed = false; g.marching = false; g.keepMoveOrder = false;
  g.seekRange = Math.max(g.seekRange || 0, 200); g.aggro = Math.max(g.aggro || 0, 30);
  g._k712Walk = true; g._k712At = rt.t || 0;   // 共通の行軍の猶予（b_depth.js k712Grace）：歩いて来る間は段の上限を待つ
  for (const u of al) { if (u.fleeing) continue; u.moveTo = null; u.target = me; u.atk = null; u.aiT = Math.random() * 0.5; }
  rt.flags._tanoFwC = (rt.flags._tanoFwC || 0) + 1;
}
function tanoFarPull(rt, dt) {
  const F = rt.flags, me = rt.player?.u, C = F.dp?.cur, W = rt.world, A = rt.army;
  if (K1225TFP_OFF || !me?.alive || rt.over || !W?.heightAt || !A || F.k652m !== 'on' || !C || C.s?.kind !== 'fight' || (rt.t || 0) - (C.t0 || 0) < 20 || (F._tanoFpT = (F._tanoFpT || 0) - dt) > 0) return;
  F._tanoFpT = 1;
  const P = me.pos;
  for (const g of C.groups || []) {
    if (!g || g._tanoFp || g.team === me.team || !g.units) continue;
    const al = g.units.filter((u) => u.alive && !u.gone && !u.dying && !u.isStruct);
    // 12/25 14:30 UTC クラウド 田野の持ち主（act bot --mobile 1301 の381秒〔失〕『麟岳和尚』・1246 の342秒〔失〕『橋の袂』：本人は谷の西 (-26,-2)・(10,-9) に四十秒立ち、
    //   一番近い敵は百二十〜百六十m 先。今の段の組が谷道の見通しの中（画面に映る・見える所）に立つと下の置き直しに掛からず、また置き直す先が見つからない時も、組はそのまま遠くで止まっていた）
    //   → 遠い（全員九十m より遠い）まま八秒続いた組は、映っていても置き直せなくても、本人へ歩いて寄せ（下知 attack・的は本人・一組一度だけ）、
    //   歩いて来る間は共通の行軍の猶予（k712Grace：出てから六十秒まで）で段の上限を待つ（消さない・飛ばさない・人数と強さは同じ）。?k1225tfw=0 で前
    // 12/25 18:35 UTC クラウド 田野の持ち主（act bot --mobile 1808 の429秒〔失〕『麟岳和尚』：本人は柵の西の口 (104,0)・麟岳の供は屋敷の東 (177,-5) に出て
    //   七十m＝九十m の内なので下の手に掛からず、真っ直ぐ本人へ寄ると屋敷の家に当たって北の柵の際 (132,-14) へ逸れ、北は歩けない斜面で止まった）
    //   → 本人が屋敷より西に居て、今の段の組の真ん中が屋敷の中か東の袋（x112 より東）で八秒止まっていれば、家と陣幕を避ける庭の南（北の組は北）の道を通って西の口へ歩かせ、
    //   口に着いたら本人へ寄せる（一組一度・歩く間は共通の行軍の猶予で段の上限を待つ・消さない・飛ばさない）。?k1225yp=0 で前
    if (!K1225YP_OFF && al.length && !g._tanoYp && P.x < 110 && g.team === 1) {
      let cx = 0, cz = 0; for (const u of al) { cx += u.pos.x; cz += u.pos.z; } cx /= al.length; cz /= al.length;
      // 歩いて来ている組（物見など谷道を下りて来る組）は崩さない：組の真ん中が八秒続けて一秒に〇・六m も動かない時だけ
      const L = g._tanoYpL, still = L && Math.hypot(cx - L.x, cz - L.z) < 0.6; g._tanoYpL = { x: cx, z: cz };
      g._tanoYpN = still ? (g._tanoYpN || 0) + 1 : 0;
      if (cx > 112 && cz > -18 && cz < 16 && g._tanoYpN >= 8 && !al.some((u) => Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 15)) {
        g._tanoYp = rt.t;
        const H = g._hideWalk; if (H) { g.order = H.keep.order; g.dest = H.keep.dest; g.path = H.keep.path; g.onArrive = H.keep.onArrive; g._hideWalk = null; g._hideD = null; }
        const path = cz < -5 && cx < 144 ? [[118, -9], [108, -1], [101, 0]] : [[cx > 144 ? 141 : Math.min(cx, 140), 10], [118, 10], [108, 1], [101, 0]];
        g.order = 'path'; g.path = path; g.pathIdx = 0; g.dest = null; g.stay = false; g.fixed = false; g.keepMoveOrder = false;
        g._k712Walk = true; g._k712At = rt.t || 0;
        g.onArrive = (gg) => { const m = rt.player?.u; if (!m?.alive) return; gg.order = 'attack'; gg.path = null; gg.anchor = { x: m.pos.x, z: m.pos.z }; gg.seekRange = Math.max(gg.seekRange || 0, 120); gg.aggro = Math.max(gg.aggro || 0, 30);
          for (const u of gg.units) if (u.alive && !u.fleeing) { u.moveTo = null; u.target = m; u.aiT = Math.random() * 0.5; } };
        for (const u of al) { if (u.fleeing) continue; u.moveTo = null; u.target = null; u.atk = null; }
        F._tanoYpC = (F._tanoYpC || 0) + 1;
        continue;
      }
    }
    if (g._tanoYp && g.order === 'path' && rt.t - g._tanoYp < 50) continue;   // 庭の道を歩く間は下の手で崩さない
    const far = al.length && al.every((u) => Math.hypot(u.pos.x - P.x, u.pos.z - P.z) >= 90);
    if (far && !K1225TFW_OFF && !g._tanoFw && (g._tanoFwN = (g._tanoFwN || 0) + 1) >= 8 && (al.some((u) => u.offscreen === false || seenSpot(rt, u.pos.x, u.pos.z, 2)) || (g._tanoFpN || 0) >= 10)) {
      g._tanoFw = rt.t; tanoFarWalk(rt, g, al, me); continue;
    }
    if (!far) g._tanoFwN = 0;
    if (!al.length || al.some((u) => u.offscreen === false || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 90 || seenSpot(rt, u.pos.x, u.pos.z, 2))) { g._tanoFpN = 0; continue; }
    if ((g._tanoFpN = (g._tanoFpN || 0) + 1) < 8) continue;
    let spot = null, bd = 1e9; const c = al[0].pos;
    for (const [x, z] of TANO_ROAD_PTS) { const dp = Math.hypot(x - P.x, z - P.z); if (dp < 40 || dp > 55) continue;
      const h = W.heightAt(x, z); if (Math.abs(h - P.y) > 6 || (W.walkable && W.walkable(x, z, h) === false) || seenSpot(rt, x, z, 8)) continue;
      if (A.wallBetween && A.wallBetween(P, -1, { x, z })) continue;
      const du = Math.hypot(x - c.x, z - c.z); if (du < bd) { bd = du; spot = { x, z }; } }
    if (!spot) continue;
    g._tanoFp = rt.t;
    const H = g._hideWalk; if (H) { g.order = H.keep.order; g.dest = H.keep.dest; g.path = H.keep.path; g.onArrive = H.keep.onArrive; g._hideWalk = null; g._hideD = null; }
    g.order = 'attack'; g.dest = null; g.path = null; g.anchor = { x: P.x, z: P.z }; g.stay = false; g.fixed = false; g.marching = false; g.seekRange = Math.max(g.seekRange || 0, 60);
    al.forEach((u, i) => { const tx = spot.x + ((i % 4) - 1.5) * 1.6, tz = spot.z + (Math.floor(i / 4) - 1) * 1.6;
      u.pos.x = tx; u.pos.z = tz; u.pos.y = W.heightAt(tx, tz); u._cpx = undefined; u.warpedOnce = true; u.jamT = 0; u.jammed = false; u.moveTo = null; u.target = me; u.atk = null; u.aiT = Math.random() * 0.5;
      if (u.mesh) u.mesh.position.copy(u.pos); });
    F._tanoFpC = (F._tanoFpC || 0) + 1;
  }
}
{ const up3 = tano.update;
  tano.update = function (rt, dt, ...a) { const r = up3.call(this, rt, dt, ...a); tanoFarPull(rt, dt); return r; };
  const ht3 = tano.k780HoldTick;
  tano.k780HoldTick = function (rt, dt, ...a) { const r = ht3?.call(this, rt, dt, ...a); if (jikanFrozen(rt)) tanoFarPull(rt, dt); return r; };
}

// 12/26 15:25 UTC クラウド 田野の持ち主（K1497「易しすぎにしない」・act bot --mobile 1402『67人斬った・受けた傷 309 でも一度も倒れず・ちょっと簡単すぎ・もっと強い奴と斬り合いたい』）：
//   続きの段（屋敷の庭〜土屋の兵の十段・660秒）の組は本人に当たる一太刀が既定の重さ（倍1）のままで、四秒息を継げば命が戻り、斬り合いに怖さが無かった
//   → 続きの段の今の組（C.groups）の刃と弾が本人に当たる時だけ一・三五倍に重くする（田野の近習・側近は逃げ場を失い死に物狂いで斬り合った・『信長公記』巻十五）。
//   名のある将の一太刀は一・五倍。味方の先手との押し合い（dmgMult）・人数・湧き・出所・出し入れ・描く物は触らない。本人の命が三割より下の時は寄せの出所が遠くなる（k1213tf）のはそのまま・?k1226dk=0 で前
{ const K1226DK_OFF = /[?&]k1226dk=0(&|$)/.test(globalThis.location?.search || '');
  const K1226DR_OFF = /[?&]k1226dr=0(&|$)/.test(globalThis.location?.search || '');
  // 12/27 00:05 UTC 同じ持ち主（act bot 2354 の635秒〔倒れ〕：最後の土屋の兵の段で、二つ前の段の『小原の組』と前の段の『側近の組』の崩れた残りに囲まれた）
  //   → 前の段で崩れたまま残る組（今の段の組でない）の本人への一太刀は四割。今の段の崩れは七割のまま。?k1226dl=0 で前
  const K1226DL_OFF = /[?&]k1226dl=0(&|$)/.test(globalThis.location?.search || '');
  // 12/27 03:20 UTC 同じ持ち主（act bot 0113 の555秒〔倒れ〕：最後の土屋の兵の段で、前の段の刻切れで残った『側近の組』〔崩れず踏み止まる・hol/att〕が
  //   一・三五倍のまま本人の二・六〜三・七m から八太刀。周りの敵は二十四〜三十一）→ 一・三五倍（死に物狂い）は自分の段の間だけ。段が移った後に踏み止まって残る組は
  //   元の重さへ戻す（崩れた残りの四割はそのまま）。また今の段でも、本人の命が半分を切った間は一・三五倍を外す（act bot 0315・0317・0318 も三本とも
  //   続きの段で退きながら背から斬られて倒れた：半分までは重い一太刀で追い込み、そこから先は元の重さで逃げ切る・立て直す間を残す）。
  //   人数・湧き・出し入れ・描く物は触らない。?k1227pp=0 で前
  const K1227PP_OFF = /[?&]k1227pp=0(&|$)/.test(globalThis.location?.search || '');
  const up3 = tano.update;
  tano.update = function (rt, dt, ...a) {
    const r = up3.call(this, rt, dt, ...a);
    const F = rt.flags, C = F.dp?.cur;
    if (!K1226DK_OFF && C && C.s?.kind === 'fight' && Array.isArray(C.groups) && (F._tanoDkT = (F._tanoDkT || 0) - dt) <= 0) {
      F._tanoDkT = 1;
      for (const g of C.groups) if (g && g.team !== (rt.player?.u?.team ?? 0) && !g._tanoDk) { g._tanoDk = true; g.dmgMultPlayer = Math.max(g.dmgMultPlayer ?? (g.dmgMult ?? 1), (g.dmgMult ?? 1) * 1.35);
        // 名のある将（土屋昌恒『片手千人斬り』・秋山摂津守・麟岳和尚ほか）は一太刀をさらに一・五倍（act bot 1511：侍から受けた傷 3＝将と斬り合っても怖くない）
        for (const u of g.units || []) if (u.name && !u.isPlayer && u.alive && Number.isFinite(u.dmg)) u.dmg *= 1.5;
        // 12/27 02:10 UTC 同じ持ち主（act bot 0200 の563秒〔倒れ〕：受けた傷の鉄砲95＝一発31。0113 も鉄砲78・0008 は鉄砲109 弓47）：一・三五倍が共通の army_ranged.js 369 で弾にも効き、
        //   十三〜十八m 先の見えにくい鉄砲で命を削られてから囲まれて倒れていた → 一・三五倍は刃だけ（共通の dmgMultPlayerMelee・今福・杭瀬川と同じ）。弾は敵の既定の重さ。?k1226dg=0 で前
        if (!/[?&]k1226dg=0(&|$)/.test(globalThis.location?.search || '')) g.dmgMultPlayerMelee = true;
        if (!K1226DR_OFF) { g._tanoDkM = g.dmgMultPlayer; (F._tanoDkGs || (F._tanoDkGs = [])).push(g); } }
      // 12/26 23:55 UTC クラウド 田野の持ち主（act bot --mobile 2340 の524秒〔倒れ〕：最後の八太刀は皆『麟岳の供』の退く・崩れた（退・崩）兵からで、
      //   受けた傷には前の段の刻切れで崩れた『山の逃げ手』の五十四も入っていた＝逃げ腰の兵の刃が一・三五倍のまま本人を削っていた）
      //   → 一・三五倍にした組が退く・崩れた後は、本人へ当たる一太刀を元の重さへ戻す（崩れた組は七割）。死に物狂いで斬り合うのは踏み止まる間だけ。?k1226dr=0 で前
      const pu0 = rt.player?.u, lowHp = !!(pu0?.maxHp && pu0.hp < pu0.maxHp * 0.5);
      if (!K1226DR_OFF && F._tanoDkGs) F._tanoDkGs = F._tanoDkGs.filter((g) => {
        if (!g || !g.count) return false;
        const base = g.dmgMult ?? 1;
        if (g.routed || g.order === 'flee') g.dmgMultPlayer = base * (K1226DL_OFF || C.groups.includes(g) ? 0.7 : 0.4); else if (g.order === 'retreat' || (!K1227PP_OFF && !C.groups.includes(g))) g.dmgMultPlayer = base; else g.dmgMultPlayer = !K1227PP_OFF && lowHp ? base : (g._tanoDkM ?? g.dmgMultPlayer);
        return true; });
    }
    // 12/27 01:25 UTC 同じ持ち主（act bot 0008 の542秒〔倒れ〕：最後の傷は『小原の組』の弓22・鉄砲15・弓15 が皆 距0.8〜1.2m・本人は囲まれ構え崩れ
    //   ＝一m の近さの弓・鉄砲は撃つ姿が見えず『何でやられたか分かるようにしてほしい』）
    //   → 続きの段の組（今の段と前の段の dk の組）の弓・鉄砲が本人の二・五m 内に入ったら、必ず脇差を抜いて刀で斬り合う（共通の drawSidearm＝見える一太刀・九の重さ。
    //   離れれば共通の pickGun で拾い直す）。人数・湧き・出し入れ・描く物は触らない。?k1226sa=0 で前
    if (!/[?&]k1226sa=0(&|$)/.test(globalThis.location?.search || '') && C && (F._tanoSaT = (F._tanoSaT || 0) - dt) <= 0) {
      F._tanoSaT = 0.25;
      const me = rt.player?.u, A = rt.army;
      if (me?.alive && A?.drawSidearm) {
        const gs = new Set([...(Array.isArray(C.groups) ? C.groups : []), ...(F._tanoDkGs || [])]);
        for (const g of gs) if (g && g.team !== me.team) for (const u of g.units || []) {
          if (!u.alive || u.sidearm || u.mounted || u.perch || (u.type !== 'gun' && u.type !== 'bow')) continue;
          if (Math.abs(u.pos.x - me.pos.x) + Math.abs(u.pos.z - me.pos.z) > 3.5 || Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) > 2.5) continue;
          A.drawSidearm(u); F._tanoSaC = (F._tanoSaC || 0) + 1;
        }
      }
    }
    return r;
  };
}

// 12/27 08:55 UTC クラウド 田野の持ち主（act bot --mobile 0848 の497秒〔倒れ〕：最後の五太刀は今の段の『秋山の槍組』と一つ前の段の残り『小原の組』が交互）
//   b_depth は刻切れの段だけ残りを退かせ、討ち済みで移った段の残りは士気0だけ＝二割を切るまで崩れず hunt のまま次の段に重なっていた
//   → 段が移った刻に、前の段の敵の組で今の段の組に入らない物を、b_depth の timeoutFlee と同じ形で崩して逃がす（消さない・走って去るだけ）。
//   人数・湧き・出し入れ・描く物は触らない。紙 docs/specs/tano_1227ef2.md・?k1227ef2=0 で前
{ const K1227EF2_OFF = /[?&]k1227ef2=0(&|$)/.test(globalThis.location?.search || '');
  const up4 = tano.update;
  tano.update = function (rt, dt, ...a) {
    const r = up4.call(this, rt, dt, ...a);
    const F = rt.flags, C = F.dp?.cur || null;
    if (!K1227EF2_OFF && F._tanoEfC !== C) {
      const P = F._tanoEfC, me = rt.player?.u;
      F._tanoEfC = C;
      if (P && C && P.s?.kind === 'fight' && Array.isArray(P.groups) && me) {
        const now = new Set(Array.isArray(C.groups) ? C.groups : []);
        for (const g of P.groups) {
          if (!g || now.has(g) || g.team === me.team || !g.count || g.routed || g.order === 'flee' || g.order === 'retreat') continue;
          const c = g.center?.() || g.anchor; if (!c) continue;
          let dx = c.x - me.pos.x, dz = c.z - me.pos.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
          g.focus = null; g.fixed = false; g.assault = null; g.fire = false; g.noRout = false; g.morale = 0;
          g.routed = true; g.order = 'flee'; g.noRally = true; g.fleeSet = true; g.fleeDir = { x: dx, z: dz }; g.dest = null; g.path = null;
          for (const u of g.units || []) if (u.alive && !u.isPlayer && !u.fleeing) { u.routIn = Math.random() * 0.8; u.target = null; u.atk = null; u.swing = null; u.bind = null; u.moveTo = null; u.moraleFleeDir = null; }
          F._tanoEfN = (F._tanoEfN || 0) + 1;
        }
      }
    }
    return r;
  };
}

// k1228rt 12/28 10:50 UTC クラウド 田野の持ち主（K1497・act bot 六本のうち倒れ二本 1014-2・1018：秋山の槍組の段で退く本人が
//   谷の山側の切岸の際 (69,-20) へ下がり、道の側を槍組に塞がれて速0 のまま十〜十五秒突かれ続け、命を削られて次の段で倒れた）。
//   根＝共通の退き（playbot）の行き先は「敵から離れる向き」だけで、谷の田野では山側の歩けない法面へ向く。
//   → 共通の一か所は全戦に効くので触らず、田野の退きの行き先だけ谷の床（道から山側へ六m まで）に留め、
//   道に沿って東西へ下がらせる。屋敷の内外（x 104 より東）は今まで通り。遊び手の bot だけの決まりで、兵・湧き・描く物は触らない。?k1228rt=0 で前
const K1228RT_OFF = /[?&]k1228rt=0(&|$)/.test(globalThis.location?.search || '');
const tanoRtBack = { x: 0, z: 0 };
function tanoRoadZ(x) {
  if (x <= ROAD[0][0]) return ROAD[0][1];
  for (let i = 1; i < ROAD.length; i++) if (x <= ROAD[i][0]) {
    const a = ROAD[i - 1], c = ROAD[i];
    return a[1] + (c[1] - a[1]) * (x - a[0]) / (c[0] - a[0]);
  }
  return ROAD[ROAD.length - 1][1];
}
tano.botRetreatWay = (b, back) => {
  const u = b.player.u;
  if (!K1228RT_OFF && u.pos.x < 104 && back.x < 104) {
    const lim = tanoRoadZ(back.x) - 6;
    if (back.z < lim) {
      tanoRtBack.x = back.x; tanoRtBack.z = lim;
      // 既に法面へ寄っている時は、左右へ流れず道の側へ戻す
      if (u.pos.z < tanoRoadZ(u.pos.x) - 6) tanoRtBack.x = u.pos.x + Math.sign(back.x - u.pos.x) * 2;
      return valleyWay(b.army, u, tanoRtBack);
    }
  }
  return valleyWay(b.army, u, back);
};

// k0102fd（上の柵の組の守り）：守る間の柵の組が本人を的にしたら外す（刃は 0 でも振りの姿で本人を止めない）。四分の一秒ごと・柵の組の人数だけ回す
{ const up = tano.update;
  tano.update = function (rt, dt, ...a) {
    const r = up.call(this, rt, dt, ...a);
    const F = rt.flags;
    if ((F._fdG || F._kgG) && (F._fdT = (F._fdT || 0) - dt) <= 0) {
      F._fdT = 0.25;
      for (const g of [F._fdG, F._kgG]) if (g) for (const u of g.units || []) if (u.alive && u.target && u.target.isPlayer) u.target = null;
    }
    return r;
  };
}
