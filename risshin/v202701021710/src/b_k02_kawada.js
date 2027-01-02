// ======================================================================
// 徳川編 2　河田木曽川渡河・米野の戦い（慶長五年 1600・八月二十二日）　美濃への入り口、川を渡る戦
// 筋書きの正：docs/chapter3_tokugawa.md の「2. 河田木曽川渡河・米野」
// 11/4 kaito「今夜までに史実どおりの布陣と流れに作り直す」：布陣と流れは docs/battle_refs/k02_kawada.md の「11/4 布陣と流れ」。
//   木曽川は東から西へ流れ、川島の辺りで南の筋・北の筋に分かれて中洲の小屋場島を抱く。
//   東軍（河田の手）：池田輝政（総大将・南岸の本陣の床几）・池田長吉・浅野幸長・一柳直盛（道案内の先手）・山内一豊（東の浅瀬）。
//   西軍（織田秀信方）：北岸の柵に木造長政の鉄砲組、下流の米野村に百々綱家と飯沼長資、北の新加納の砦に殿。秀信は川手の本陣（出さない）。
//   流れ：①明け方に南の筋を渡り小屋場島へ（北岸から撃たれる）②北の筋を渡り柵の内の木造長政の旗本を追い払う（大塚権太夫が一番に上がる）
//         ③北岸を下流の米野村へ。昼、百々綱家の隊と組み合う（飯沼長資が大塚を討って出て、討ち死にする）④新加納の砦の殿を破る→秀信は岐阜城へ退く
//   11/5 専門家の目：木造長政と百々綱家は米野で死なず、岐阜城へ退いて翌二十三日も城を守った（英語版 Wikipedia「Battle of Gifu Castle」の将の欄・
//   battle_learn の「岐阜城の戦いで降伏を勧めた」）。二人は討たせず柵と村から退かせ、ここで討ち死にした飯沼長資を討つ相手にする。
//   11/6 専門家の目：木曽川を守ったのは木造具政（1530 生）の子の木造長政（大膳。ja Wikipedia「木造長政」：米野で千の兵・岐阜城で七曲口）。
//   史跡の案内板は父の名で書くが、名は長政にする（図鑑 zukan_people も長政）。
//   織田秀信方は本物の織田家なので、旗と紋は織田木瓜（徳川編の noOda が永楽銭の背旗と桐の紋に替えていたのを、この戦では止める）。
// 11/3 kaito AP〜AT：見せかけの軍勢（addDistantArmy・clash）は出さない。見える兵は全部本物。兵の比は東軍一万八千・織田勢三千（六対一）。
//   旗はこの戦の家だけ：池田の揚羽蝶・浅野の違い鷹の羽・山内の丸に三つ柏・一柳の釘抜（11/5 共通の係が紋を足した）・織田秀信方は木瓜。
//   福島正則は下流の尾越（起の渡し・今の一宮市起）から渡ったので河田に出さない（11/5 専門家の目：前は「上流」と誤っていた）。
// 負け方：討たれる。目標が未達の間は経過時間だけで負けにしない。
// 向き：北が -z（美濃・岐阜）、南が +z（尾張・清洲）。浅瀬は x = -60（河田の渡し）と x = 80。
// 地形：国土地理院の標高（dem_kawada.js・tools/dem.mjs の kawada）は低い平野の起伏だけ写し、川は手で掘る。水平は実の 1/6 より縮めた（米野・新加納は歩いて行ける遠さに）。
// ======================================================================
import { litWood } from './lit_wood.js';
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { wideOf } from './field_wide.js';
const WD = wideOf('k02_kawada');
const K1225VK_OFF = /[?&]k1225vk=0\b/.test(typeof location !== 'undefined' ? location.search : '');   // 12/25 映っている兵を消さない   // K834 共通の倍（field_wide.js）
import { k652Escort } from './k652_escort.js';
import { jikanHold } from './k780_jikan.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { demSample } from './dem.js';
import DEM from './dem_kawada.js';
import { nobori, jinmaku, kagaribi, palisade, shogi, village, kabukimon, yagura } from './props.js';
import { NAKA } from './naka.js';
import { RANKS } from './state.js';
import { STAGES } from './stages.js';
import { sfx } from './audio.js';
import { allyGroup, enemyGroup, nm } from './bhelp.js';
import { distToPolyline } from './world.js';
import * as DP from './b_depth.js';
import { depthStart, depthTick, depthBot, depthJump } from './b_depth.js';
// 12/25 07:50 UTC クラウド k02（K1497 kaito 12/25「走っただけでミッションクリアされる…全部治して」）：①小屋場島へ渡る段は着くだけで〔済〕と音が出ていた→印を出さず次の段の札へ黙って替える（段の進み・兵の数と強さは同じ・?k1225kw=0 で前）
const K1225KW_OFF = typeof location !== 'undefined' && /[?&]k1225kw=0\b/.test(location.search);
import { routeTools } from './b_k_route.js';
import { timeslipField } from './timeslip_field.js';
import { revealName } from './battle_intel.js';
import { notice } from './senkyo.js';
import { GENERALS } from './units_data.js';
import { KACCHU } from './kacchu_data.js';
import { isEn, addEn } from './i18n.js';
import { realCapOf } from './device_tier.js';
import { tedoMemCap } from './tedorigawa/yasumi.js';   // K659 携帯の本物の兵の間引き（共通・上限を越える時だけ）
import { install as installTosen, depthPlan as kawadaDepth } from './k02_kawada/tosen.js';   // 渡河の厚み・米野の押し合い・追撃・岐阜への知らせ（toku15 の 2）
// K516 英語版：英語の時だけ戦の字の英訳を読む（日本語の時は読まない・重さ0）
if (isEn()) { try { addEn((await import('./i18n_k02_kawada.js')).default); } catch (e) {} }

// 慶長五年の名乗りは池田照政（井伊直政の書状。「輝政」に改めたのは慶長十二年頃）。顔と具足は輝政の物を使う
if (GENERALS['池田輝政'] && !GENERALS['池田照政']) GENERALS['池田照政'] = GENERALS['池田輝政'];
if (KACCHU['池田輝政'] && !KACCHU['池田照政']) KACCHU['池田照政'] = KACCHU['池田輝政'];

// ---- 場所（ゲームの座標） ----
const START = { x: -60 * WD, z: 78 * WD };       // 南の野（池田の先手の集まる所）。11/8 critic60 二1：始まりの一枚で南の筋が霧の向こうに見える近さへ（前は z 110 で川が写らなかった）
const HONJIN = { x: -24 * WD, z: 132 * WD };     // 池田輝政の本陣（南岸の堤の後ろ・陣幕と床几）
const ISLE = { x: -56 * WD, z: 4 * WD };         // 中洲の小屋場島（輝政が旗を立てた松）
const NORTH = { x: -60 * WD, z: -38 * WD };       // 北岸の守り（木造長政の鉄砲組）
const GUARD = { x: -60 * WD, z: -56 * WD };       // 柵の内の木造長政の旗本
const YONENO = { x: -140 * WD, z: -68 * WD };     // 米野村（北岸を下流へ。百々綱家）
const SHINKANO = { x: -84 * WD, z: -184 * WD };   // 新加納の砦（岐阜への道）

const KISO = [[-300 * WD, 6 * WD], [-130 * WD, 3 * WD], [-60 * WD, 2 * WD], [20 * WD, -2 * WD], [100 * WD, -4 * WD], [300 * WD, 0]];
// 慶長の頃の木曽川は川島で幾筋にも分かれた（「川島」の名の元）。南の筋と北の筋の二本、間を小屋場島に
// 11/6 kaito の目「木曽川なのに幅 4〜5m の小川」：一筋を幅二十余歩（半幅 12・11）に広げ、間の小屋場島も二十歩ほどの中洲に。岸と陣は北へずらした
const KISO_S = KISO.map(([x, z]) => [x, z + 24]), KISO_N = KISO.map(([x, z]) => [x, z - 18]);
// 浅瀬は馬が渡りきれる幅（BK2：浅瀬の端から入った馬が川の中で止まらない）。深みは人も馬も入れない
const FORDS = [{ x: -60 * WD, w: 16 }, { x: 80 * WD, w: 12 }];
// 11/6 夜（fixc0939_k02_kawada）：浅瀬の所だけ川床が水面より上に出て、川の真ん中に乾いた道と菱形の水たまりが出ていた（写真）。
//   水面を川に沿って平らに決め（levelAt）、浅瀬は川の幅いっぱいに脛から膝の水の平らな床にする
const fordK = (x) => { let k = 0; for (const f of FORDS) k = Math.max(k, Math.max(0, Math.min(1, (f.w - 2 - Math.abs(x - f.x)) / 4))); return k; };
const flat0 = (x) => 0.1 + x / WD * 0.0012, LEVEL = (x) => flat0(x) - 0.3;
const FORT_IN = { x: SHINKANO.x, z: SHINKANO.z - 2 };     // 新加納の砦の内（柵で囲った中ほど）
const FORT_GATE = { x: SHINKANO.x, z: SHINKANO.z + 18 };   // 新加納の砦の南の木戸の前
// 案内は木戸を抜けた所へ。迂回用の手前の地点を指すと、入口で印が背後へ戻る。
const FORT_ENTRY = { x: SHINKANO.x, z: SHINKANO.z + 8 };
const inFort = (p) => Math.abs(p.x - FORT_IN.x) < 19.5 && p.z < FORT_IN.z + 11.5 && p.z > FORT_IN.z - 11.5;
// 柵ぎわと木戸の前の兵も守備に含める。砦を離れた兵だけを残敵探しの対象から外す。
const defendingFort = (p) => Math.abs(p.x - SHINKANO.x) <= 23 && p.z >= SHINKANO.z - 17 && p.z <= SHINKANO.z + 13;
const GATE = { x: NORTH.x, z: NORTH.z - 10 };        // 北岸の柵の口
const insideNorthGuard = (p) => Math.abs(p.x - GUARD.x) < 34 && p.z < GATE.z && p.z > GUARD.z - 30;
// 11/18 クラウド：柵の前で旗本と斬り合っている本人も「着いて戦った」に数える（act bot で柵の口の手前に百秒立ち、段②が二百秒かかった）
const atNorthGuard = (p) => insideNorthGuard(p) || (p.z < NORTH.z + 6 && Math.hypot(p.x - GUARD.x, p.z - GUARD.z) < 26);
// 北岸で守りが崩れる位置と、段を終える位置を揃える。
const atNorthBattle = (p) => atNorthGuard(p) || (p.z < NORTH.z + 20 && Math.hypot(p.x - GATE.x, p.z - GATE.z) < 32);
const ROUTE = [[-60 * WD, 160 * WD], [-60 * WD, 110 * WD], [-60 * WD, 66 * WD], [-60 * WD, 46 * WD], [-58 * WD, 18 * WD], [ISLE.x, ISLE.z], [-60 * WD, -10 * WD], [NORTH.x, NORTH.z], [GATE.x, GATE.z], [-84 * WD, -60 * WD], [-112 * WD, -66 * WD], [YONENO.x, YONENO.z], [-118 * WD, -80 * WD], [-112 * WD, -112 * WD], [-104 * WD, -146 * WD], [SHINKANO.x, SHINKANO.z + 24], [SHINKANO.x, SHINKANO.z]];

// 11/8 critic60 四3「甲冑の基本は黒」：池田の侍の具足が赤茶に出ていた。東軍の四家は黒漆の具足に紺の縅
const BLACK = { armor: 0x1e1b19, lace: 0x2c3448 };
const IKEDA = { flag: 'ageha', ...BLACK };                                   // 池田の揚羽蝶
const ASANO = { flag: 'asano', ...BLACK };                                   // 浅野の丸に違い鷹の羽
const YAMAUCHI = { flag: 'kashiwa', ...BLACK }, HITOTSU = { flag: 'kuginuki', ...BLACK };   // 山内の丸に三つ柏・一柳の釘抜（textures。11/5 共通の係）
const WEST = { armor: 0x2a2622, lace: 0x7a3a2a, flag: 'oda' };    // 織田秀信方の木瓜
// 名のある将（busho）は自分の具足（kacchu_data）のまま。家の黒は兵だけに着せる
const dress = (list, lk) => list.map((s) => { const { armor, lace, ...rest } = lk; return { ...s, o: { ...(s.type === 'busho' && lk === WEST ? lk : s.type === 'busho' ? rest : lk), ...(s.o || {}) } }; });

// ---- 地形：低い平野。堤が川に沿って走り、田が広がる ----
// 11/6 専門家の目：前は標高の起伏がそのまま川の中まで入り、水面が低い岸に合わせて下がって、浅瀬の川床より低くなっていた（浅瀬が乾いた草地）。
//   川の両岸から六十歩の内は、東（上流）から西（下流）へゆるく下がる河原の面に均し、二筋の流れの芯を一段掘り下げる（水面は岸より下、浅瀬は脛まで水）
// 12/30 クラウド v1（K1756-115「後半はどれも同じ草の原」「北岸へ渡った後は川が一度も見えない」）：続きの三段は字では 閻魔堂 → 渡し場・川手の町口 → 岐阜への辻の竹藪 と
//   場所が変わるのに、段の場所は三つとも砦の北の同じ一点で、渡し場に川も、町口に町も、竹藪も無かった。砦の西に境川（昔の木曽川の筋）の浅い流れ・川手の家並み・
//   辻の竹藪を置き、段の場所を順にそこへ移す（敵の名・数・強さ・字は同じ）。紙 docs/specs/k1756_115_kawada_1230.md・?v1kw=0 で前
const V1KW = !(typeof location !== 'undefined' && /[?&]v1kw=0\b/.test(location.search));
const SAKAI = [[-186, -470], [-188, -380], [-197, -318], [-190, -266], [-208, -230], [-262, -220], [-460, -212]];   // 境川（脛までの浅い流れ。北から来て川手の南を西へ）
const KAWATE = { x: -236, z: -262 }, TSUJI = { x: -296, z: -314 };   // 川手の町口（渡しの西の岸）・岐阜への辻
const ROAD2 = [[SHINKANO.x, SHINKANO.z - 18], [-166, -308], [-194, -290], [KAWATE.x, KAWATE.z], [-268, -286], [TSUJI.x, TSUJI.z], [-300, -400]];
const XY = 6 / WD, D0 = demSample(DEM, 0, 0);
const smooth01 = (t) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
function height(x, z) {
  const n = Math.max(-1, Math.min(1.5, (demSample(DEM, x * XY, z * XY) - D0) * 0.25));
  let h = n + 0.25 * Math.sin(x / WD * 0.05 + 0.6) * Math.cos(z / WD * 0.04);   // K834 広い戦場：起伏は前の座標で測って引き伸ばす
  const d = distToPolyline(x, z, KISO);
  const plain = smooth01((74 - d) / 26);   // 1：河原の面（d < 48）・0：田の起伏（d > 74）
  if (plain > 0) h = h * (1 - plain) + (0.1 + x / WD * 0.0012) * plain;
  const fk = fordK(x), dS = distToPolyline(x, z, KISO_S), dN = distToPolyline(x, z, KISO_N);
  // 水面は河原より三十センチ下。五十センチだけ掘ると深みまで二十センチになり、どこでも渡れていた。
  h -= (2.7 * Math.exp(-((dS / 8) ** 2)) + 2.6 * Math.exp(-((dN / 7) ** 2))) * (1 - fk) + 0.62 * Math.max(smooth01((18 - dS) / 4), smooth01((17 - dN) / 4)) * fk;
  h += 1.3 * Math.exp(-(((d - 44) / 5) ** 2));    // 川の両岸の堤
  h += 0.45 * Math.exp(-(((d - 3) / 6) ** 2));     // 中洲（小屋場島）の砂の高まり
  if (V1KW && x < -160 && z < -190) { const ds = distToPolyline(x, z, SAKAI); if (ds < 14) h -= 0.6 * smooth01((13 - ds) / 7); }   // 境川：深みの無い浅い流れ
  return h;
}

const { way: wayRaw, routeAt } = routeTools(ROUTE, 'k02');
const { way: eastWay } = routeTools([[80 * WD, 78 * WD], [80 * WD, 46 * WD], [80 * WD, 4 * WD], [80 * WD, -38 * WD], [80 * WD, -56 * WD]], 'k02east');
const EAST_EXIT = { x: 80 * WD, z: -56 * WD };
// 道の角は 1.5 歩の内で次へ送るが、着いたとみなす輪が 2 歩で、角の 2 歩手前で止まったままになった（11/6 流しで新加納の手前に四分）。輪を 1 歩に
// 12/05 クラウド k02 持ち主（act bot --mobile 221秒★★：池田の三陣 東 一 の7人が中洲の陣幕の西の幕 (-48,4) に押し付けられ、六歩先の幕の内の持ち場へ行けず重なって止まる）：
//   幕の当たり（props.js solidSeg）は wallBetween に入らないので、道の選びが幕を知らずに真っ直ぐ当てていた。幕の内外をまたぐ行き先は南の口を通す
const MAKU = { x: ISLE.x + 16, z: ISLE.z + 0.5, hw: 8, hd: 5, gap: 10 };
let makuUp = false;
const inMaku = (o) => Math.abs(o.x - MAKU.x) < MAKU.hw + 0.4 && Math.abs(o.z - MAKU.z) < MAKU.hd + 0.4;
const atMouth = (o) => Math.abs(o.x - MAKU.x) < MAKU.gap / 2 - 1 && Math.abs(o.z - (MAKU.z + MAKU.hd)) < 1.6;
function makuWay(u, p, want) {
  const pin = inMaku(p), win = inMaku(want);
  if (atMouth(p) || pin && win) return null;
  const q = u._k02Maku || (u._k02Maku = { x: 0, z: 0, botRadius: 0.6 });
  const lane = ((u.slot ?? u.id ?? 0) % 5 - 2) * 1.2, south = MAKU.z + MAKU.hd + 2.2, sideX = MAKU.hw + 2.2;
  // 内から外へ：南の口の外へ出てから
  if (pin) { q.x = MAKU.x + lane; q.z = south; return q; }
  // 外から内へ：横や北にいる時は南の角の外へ回り、口の前へ
  if (win) {
    if (p.z < south - 0.8 && Math.abs(p.x - MAKU.x) < sideX - 0.2) { q.x = MAKU.x + (p.x < MAKU.x ? -sideX : sideX); q.z = p.z; return q; }
    if (p.z < south - 0.8) { q.x = p.x; q.z = south; return q; }
    q.x = MAKU.x + lane; q.z = south; return q;
  }
  // 外から外へ：真っ直ぐ行くと幕を抜ける時は、横の外を回る
  if (!segHitsMaku(p, want)) return null;
  const side = (p.x + want.x) / 2 < MAKU.x ? -sideX : sideX;
  if (Math.abs(p.x - MAKU.x) < sideX - 0.2) { q.x = MAKU.x + side; q.z = p.z; return q; }
  q.x = p.x; q.z = want.z < MAKU.z ? MAKU.z - MAKU.hd - 2.2 : south; return q;
}
// 線が幕の箱（少し広げた）を通るか（Liang-Barsky・毎コマ呼ぶので配列を作らない）
let clipT0 = 0, clipT1 = 1;
const clip = (P, Q) => {
  if (P === 0) return Q >= 0;
  const r = Q / P;
  if (P < 0) { if (r > clipT1) return false; if (r > clipT0) clipT0 = r; } else { if (r < clipT0) return false; if (r < clipT1) clipT1 = r; }
  return true;
};
function segHitsMaku(a, b) {
  clipT0 = 0; clipT1 = 1;
  const dx = b.x - a.x, dz = b.z - a.z, ex = MAKU.hw + 0.5, ez = MAKU.hd + 0.5;
  return clip(-dx, a.x - (MAKU.x - ex)) && clip(dx, MAKU.x + ex - a.x) && clip(-dz, a.z - (MAKU.z - ez)) && clip(dz, MAKU.z + ez - a.z) && clipT0 <= clipT1;
}
// 砦の柵の外の四つの角（三歩外）と、線分が柵の囲い（半歩の余裕）を跨ぐかの見立て（Liang–Barsky）
const K02_FORT_CORNERS = [[-23.5, 13.5], [23.5, 13.5], [-23.5, -17.5], [23.5, -17.5]];
const k02CrossFort = (a, c) => {
  const S = SHINKANO, x0 = S.x - 20.5, x1 = S.x + 20.5, z0 = S.z - 14.5, z1 = S.z + 10.5, dx = c.x - a.x, dz = c.z - a.z;
  let t0 = 0, t1 = 1;
  for (const [pp, qq] of [[-dx, a.x - x0], [dx, x1 - a.x], [-dz, a.z - z0], [dz, z1 - a.z]]) {
    if (pp === 0) { if (qq < 0) return false; continue; }
    const r = qq / pp;
    if (pp < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  return t0 < t1;
};
const k02FortExit = (p, want, u) => {
  const S = SHINKANO, i = Math.max(0, u.group?.units.indexOf(u) ?? 0), lane = (i % 3 - 1) * 1.1;
  // 南の木戸（幅九）と北の搦手の口（幅七）。行き先までの道のりが短い方
  const viaS = Math.hypot(p.x - S.x, p.z - (S.z + 10)) + Math.hypot(want.x - S.x, want.z - (S.z + 13));
  const viaN = Math.hypot(p.x - S.x, p.z - (S.z - 14)) + Math.hypot(want.x - S.x, want.z - (S.z - 17));
  const north = viaN < viaS, gz = north ? S.z - 14 : S.z + 10, sg = north ? -1 : 1;
  const q = u._k02FortOut2 || (u._k02FortOut2 = { x: 0, z: 0, botRadius: 0.6 });
  if (Math.abs(p.x - S.x) > 2.2 && (gz - p.z) * sg > 2.5) { q.x = S.x + lane; q.z = gz - sg * 3; }
  else { q.x = S.x + lane; q.z = gz + sg * (3 + (i % 2) * 1.2); }
  return q;
};
const kawadaWay = (army, u, want) => {
  // 退避で選んだ直進先は、歩く処理がもう一度道を選ぶ時にも維持する。
  const back = u._k02BackDirect;
  u._k02BackDirect = null;
  if (back && back.x === want.x && back.z === want.z) return want;
  if (makuUp && u.pos.z > -12 * WD && u.pos.z < 22 * WD && Math.abs(u.pos.x - MAKU.x) < 30) { const m = makuWay(u, u.pos, want); if (m) return m; }
  // 号令を受けた手勢も南の木戸から入る。道具側は九歩以内の目的地へ
  // 直進するため、側面の柵越しに近い敵を狙うと、口へ回らず止まっていた。
  const p = u.pos;
  // 北岸の柵は飾りの当たりなので wallBetween では見つからない。
  // 柵越しの持ち場へ向かう味方は、口の幅の中で筋を分けて通す。
  if (u.team === 0 && p.z > NORTH.z - 27 && p.z < NORTH.z && crossPal(p, want)) {   // K834：柵の帯は NORTH からの間合い（前は −65〜−38）
    // 12/26 20:35 UTC クラウド（持ち主 k02・砦の段 181〜216秒に浅野・一柳が柵の南 (-110,-65〜-79) で一秒一m 足らず・本人の七十〜百七十m 後ろ）：
    //   北の行き先へ柵を跨ぐ兵は皆柵の口（幅十四m）へ寄せていた → 柵の西の端の外を回る方が近い兵は、端の外（柵の線から四m 南か北）へ回す（?k1226wr=0 で前）
    if (!K1226WR_OFF) {
      const wx = K02_PALS[0][0] - 4 - (u.id % 3) * 0.8, wz = GATE.z + (p.z > GATE.z ? 4 : -4);
      if (Math.hypot(p.x - wx, p.z - wz) + Math.hypot(want.x - wx, want.z - wz) < Math.hypot(p.x - GATE.x, p.z - GATE.z) + Math.hypot(want.x - GATE.x, want.z - GATE.z) - 4) {
        const q = u._k02NorthGate || (u._k02NorthGate = { x: 0, z: 0, botRadius: 0.6 });
        q.x = wx; q.z = wz; return q;
      }
    }
    const q = u._k02NorthGate || (u._k02NorthGate = { x: 0, z: 0, botRadius: 0.6 });
    q.x = GATE.x + ((u.slot || 0) % 3 - 1) * 1.2;
    q.z = Math.abs(p.x - GATE.x) > 3 ? GATE.z + (p.z > GATE.z ? 4 : -4) : GATE.z + (p.z > GATE.z ? -4 : 4);
    return q;
  }
  // 北岸の西の柵を挟む行き先は、西端を回る。柵際で同じ道の角へ集まらないよう筋を分ける。
  if (p.x < NORTH.x - 22 && p.x > NORTH.x - 44 && p.z < NORTH.z - 10 && p.z > NORTH.z - 20 && want.x < NORTH.x - 22 && want.z > NORTH.z - 10 && army.wallBetween(p, -1, want, false)) {   // K834：柵の西の端からの間合い
    const q = u._k02NorthWest || (u._k02NorthWest = { x: 0, z: 0, botRadius: 0.6 });
    const lane = (u.id % 4) * 0.8;
    q.x = NORTH.x - 44 - lane; q.z = Math.min(p.z, NORTH.z - 13 - lane);
    return q;
  }
  // 11/28 クラウド k02 持ち主：続きの段（K652）で本人が木戸に立つと、脇に付ける味方の持ち場が柵の外（木戸の脇）に来て、
  //   砦の内の兵が南の柵へまっすぐ歩いて柵に当たり二十秒立ったまま（act bot ★★ 4回・浅野幸長の先手 (-65,-182)→(-77,-174)）。
  //   柵の内から外の行き先へは、木戸の内（中ほど）→木戸の外 の順に出す
  const S = SHINKANO, inWalls = (o) => Math.abs(o.x - S.x) < 20 && o.z > S.z - 14 && o.z < S.z + 10;
  // 11/28 05:00 同じ持ち主：柵越しでない（木戸の口を斜めに抜ける）行き先も、木戸の柱の脇で人垣になり二十秒立ったまま（act bot ★★ 3本に2本・(-77〜-88,-176〜-179)）
  //   → 木戸の筋（中ほどの二歩半）に並んでいない兵は、柵越しでなくても先に木戸の筋へ寄せてから出す
  if (inWalls(p) && !inWalls(want) && Math.abs(want.x - S.x) < 40 && want.z > S.z + 8 && (Math.abs(p.x - S.x) > 2.5 || army.wallBetween(p, -1, want, false))) {
    const q = u._k02FortOut || (u._k02FortOut = { x: 0, z: 0, botRadius: 0.6 });
    // 木戸へ寄る兵が同じ一点を目指さないよう、口の幅の内で一人ずつ筋を分ける。
    const i = Math.max(0, u.group?.units.indexOf(u) ?? 0), lane = (i % 3 - 1) * 1.1;
    if (Math.abs(p.x - S.x) > 2.5 && p.z < S.z + 8) { q.x = S.x + lane; q.z = Math.min(S.z + 6, Math.max(p.z, S.z + 3)); }
    else { q.x = S.x + lane; q.z = S.z + 13 + (i % 2) * 1.2; }
    return q;
  }
  if (inFort(want) && !inFort(p) && p.z < SHINKANO.z + 44) {
    const q = u._k02FortWay || (u._k02FortWay = { x: 0, z: 0, botRadius: 0.6 });
    const edge = Math.abs(p.x - FORT_IN.x), side = FORT_IN.x + (p.x < FORT_IN.x ? -25 : 25);
    q.x = p.x; q.z = p.z;
    if (edge < 23 && p.z <= SHINKANO.z - 14 && p.z > SHINKANO.z - 18.5) q.z = SHINKANO.z - 19;
    else if (edge < 20 && p.z > SHINKANO.z - 14 && p.z < SHINKANO.z + 10) return want;
    else if ((p.z <= SHINKANO.z - 12 || (edge >= 19.5 && p.z < FORT_GATE.z - 1)) && edge < 23) q.x = side;
    else if (Math.abs(p.x - FORT_GATE.x) > 3 && p.z < FORT_GATE.z - 1) q.z = FORT_GATE.z + 3;
    else if (Math.abs(p.x - FORT_GATE.x) > 2) { q.x = FORT_GATE.x; q.z = Math.max(p.z, FORT_GATE.z + 3); }
    else { q.x = FORT_ENTRY.x; q.z = FORT_ENTRY.z; }
    return q;
  }
  // 12/12 クラウド k02 持ち主：続きの段（K652 の脇付け）で砦の外の味方が、砦の向こうの本人へまっすぐ向かい西の柵の角に当たって
  //   八人が一点に重なり止まった（act bot --mobile 3本に2本 ★★・(-154,-295)・(-153,-285)）→ 砦の外から砦を跨ぐ行き先へは、柵の外の角（三歩外）を回る
  //   砦の内から南の木戸でない向き（北・西・東の外）の行き先へも、柵へまっすぐ当たらず近い口（南の木戸か北の搦手の口）の内→外の順に出す
  if (inWalls(p) && !inWalls(want)) {
    const out = k02FortExit(p, want, u);
    if (out) return out;
  }
  if (!inWalls(p) && !inWalls(want) && Math.abs(p.x - S.x) < 34 && p.z > S.z - 28 && p.z < S.z + 24 && k02CrossFort(p, want)) {
    const q = u._k02FortRound || (u._k02FortRound = { x: 0, z: 0, botRadius: 1 });
    let best = null, bd = 1e9;
    // 12/19 12:00 UTC クラウド（持ち主 k02・描かずの足跡 636〜666秒）：続きの段で味方二十〜三十人が同じ南西の角（三歩外）へ集まり、
    //   本人がその人垣の芯 (-157,-281) に三十秒挟まれて動けなかった（〔失〕0953 と同じ所）→ 角を回る点を兵ごとに三〜六歩外の筋へ散らし、
    //   本人は人垣の外（八歩外）を回る（12:50 から既定で入り・?k1219fc=0 で前）
    const far = K1219FC_OFF ? 0 : (u.isPlayer ? 5 : ((u.id | 0) % 4) * 1.1);
    for (const [cx0, cz0] of K02_FORT_CORNERS) {
      const cx = cx0 + Math.sign(cx0) * far, cz = cz0 + Math.sign(cz0) * far;
      const c = { x: S.x + cx, z: S.z + cz };
      if (Math.hypot(c.x - p.x, c.z - p.z) < 1.5 || k02CrossFort(p, c)) continue;
      // 12/19 12:50 UTC クラウド（持ち主 k02）：角から行き先へもまた柵を跨ぐ時は、次の角を回る道のりで数える。
      //   前は角→行き先をまっすぐに数えたので、角に着いて次の角へ一歩半出ると、着いた角の方が近く見えて戻り、
      //   角の点の前後を行き来して止まった（act bot 1228〔失〕の南東の角 (-107,-276) の四十秒）。?k1219fl=0 で前
      let tail = Math.hypot(want.x - c.x, want.z - c.z);
      if (!K1219FL_OFF && k02CrossFort(c, want)) {
        let t2 = 1e9;
        for (const [ex0, ez0] of K02_FORT_CORNERS) {
          const e = { x: S.x + ex0 + Math.sign(ex0) * far, z: S.z + ez0 + Math.sign(ez0) * far };
          if ((e.x === c.x && e.z === c.z) || k02CrossFort(c, e) || k02CrossFort(e, want)) continue;
          t2 = Math.min(t2, Math.hypot(e.x - c.x, e.z - c.z) + Math.hypot(want.x - e.x, want.z - e.z));
        }
        tail = t2;
      }
      const d = Math.hypot(c.x - p.x, c.z - p.z) + tail;
      if (d < bd) { bd = d; best = c; }
    }
    if (best) { q.x = best.x; q.z = best.z; return q; }
  }
  // 米野への下知が先に来ても、山内の手は東の浅瀬を渡りきってから西へ向く。
  // 米野をそのまま渡すと道から三十歩以上離れて案内が外れ、北の筋の深みへ斜めに進んで止まる。
  // 戦術判断の途中の行き先（21, -31）も浅瀬の外へ向かう下知。
  // 北岸の高さだけで切ると、川の縁（z -29〜-38）から西へ斜めに出て深みで止まる。
  // 東の浅瀬の幅を外れる下知は、北の乾いた岸まで渡りきってから受ける。
  if (u.pos.x > 20 * WD && u.pos.z > EAST_EXIT.z + 3 && want.x < FORDS[1].x - FORDS[1].w && want.z < 0) {
    const q = eastWay(army, u, EAST_EXIT); if (q !== EAST_EXIT) q.botRadius = 1; return q;
  }
  // 北の筋を上がった後は、柵を挟まない行き先へ隊幅を保って進む。
  // 道譲りや口の脇への一歩まで中央へ戻すと、百人余りが同じ筋へ集まり続ける。
  if (u.pos.z < -30 * WD && want.z < -30 * WD && !army.wallBetween(u.pos, -1, want, false)) return want;
  // 東の浅瀬の山内勢は河田へ横切らせない。渡り終えたら北岸を米野へ進む。
  const way = u.pos.x > 20 * WD && want.x > 20 * WD ? eastWay : wayRaw;
  const q = way(army, u, want); if (q !== want) q.botRadius = 1;
  // 12/25 23:20 UTC クラウド（持ち主 k02・物差し③⑥ 大軍で川を押し渡る）：描かずの足跡で、渡りの段の四隊（手勢十八人ほか）が南の野で
  //   道（x −96 の一筋）の点へ寄せられ幅二m の一列になり、一人一秒一m ほどしか進めず、本人が四十〜六十秒に三十〜四十m 先を一人で浅瀬を渡った
  //   → 川の南（北岸より手前）で味方が道を使う時は、行き先の道からのずれ（九歩まで・浅瀬の平らな幅の内）を保ったまま道に沿って進む（?k1225ln=0 で前）
  if (!K1225LN_OFF && q !== want && way === wayRaw && u.team === 0 && !u.isPlayer && u.pos.z > NORTH.z + 12 && want.z > NORTH.z + 12) {
    // 川の南の道はほぼ南北の一筋なので、今の所の道の x から九歩の内へ行き先の x を収め、z は行き先へ八歩ずつ寄る
    routeAt(u.pos.x, u.pos.z, _k02RT);
    const o = u._k02Lane || (u._k02Lane = { x: 0, z: 0, botRadius: 1 }), dz = want.z - u.pos.z;
    o.x = Math.max(_k02RT.x - 9, Math.min(_k02RT.x + 9, want.x)); o.z = u.pos.z + Math.sign(dz) * Math.min(8, Math.abs(dz)); return o;
  }
  return q;
};
const _k02RT = { d: 0, s: 0, x: 0, z: 0 };
// 北岸の退避先は柵を挟まない場所から選んである。砦の外から道へ戻すと、
// 内側の折れ角へ引かれて柵で止まる。川を渡る退避だけ浅瀬の道を使う。
const kawadaWithdrawWay = (army, u, want) => {
  if (u.pos.z < NORTH.z && want.z < NORTH.z) { u._k02BackDirect = want; return want; }
  return kawadaWay(army, u, want);
};
// 手当ての退避先は、今いる側から歩いて寄れる味方の後ろだけにする。
// 砦の柵越しの味方や川の深みを選ぶと、退避と木戸への入り直しを繰り返す恐れがある。
function kawadaBackAllowed(b, x, z) {
  const q = b.flags.k02BackProbe || (b.flags.k02BackProbe = { x: 0, y: 0, z: 0 });
  q.x = x; q.z = z; q.y = b.world.heightAt(x, z);
  // 11/18 08:50 UTC クラウド（持ち主 k02）：段④の始めに米野の家並みの東 (-137,-87) で千秒止まった。
  //   家は柵（wallBetween）に数えないので、村の中や家並みの向こうの味方の後ろを退き先に選び、家に当たり続けていた。
  //   米野の二つの家並み（setup の village）を通る退き先は選ばない
  const P = b.player.u.pos;
  // 村の縁にいる時は、今より村の奥へ入る退き先だけを外す
  for (const v of K02_VILLAGES) if (segNear(P.x, P.z, x, z, v.x, v.z) < Math.min(v.r, Math.hypot(P.x - v.x, P.z - v.z) - 2)) return false;
  return b.world.walkable(x, z, q.y) && !b.army.wallBetween(P, -1, q, false);
}
// 米野の家並み（setup の village の中心と半径に家の幅を足した物）
const K02_VILLAGES = [{ x: YONENO.x - 14, z: YONENO.z - 16, r: 21 }, { x: YONENO.x - 20, z: YONENO.z + 12, r: 14 }];
function segNear(ax, az, bx, bz, px, pz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const s = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
  return Math.hypot(ax + dx * s - px, az + dz * s - pz);
}
// 村・砦の守りと一騎打ちの出る位置は台本の持ち場を保つ。
// fixedSpawn だけでは guardSpawn が画面外へずらし、柵の外や大塚から遠くへ出すことがある。
const keep = (name, at, list, o = {}) => ({ name, from: { x: at.x + (o.dx || 0), z: at.z + (o.dz || 0) }, noGuard: true, width: o.width || 10, list, seek: o.seek || 50, morale: o.morale || 90 });
// 本陣の総大将は床几に腰を掛けたまま（army_move の陣中の座り。立つのは敵が寄った時だけ）
const seat = (u) => { if (u) u.jinchu = { standing: false, t: 99, len: 99, danger: false }; };
// 段の中の組を名で探し、持ち場に留める（名のある将の旗本は前へ出ない・背を向けて歩かない。BK5）
function holdGuard(C, name, at, facing) {
  const g = C && C.groups.find((q) => q.name === name);
  if (g && !g.routed && g.order !== 'retreat') {
    g.order = 'hold'; g.anchor.x = at.x; g.anchor.z = at.z; g.facing = facing; g.aggro = 9;
    // 生存の指定だけでは、主人公の攻撃で共通の手傷退却が先に起きる。
    // 旗本が崩れて退く下知が出るまで、目標の守将を持ち場に残す。
    // 11/21 19:50 UTC クラウド（持ち主 k02）：act bot が段②の柵の内で木造長政の太刀だけで命百を削られ倒れた（武将の傷216・三秒ごと）。
    //   討てない（invuln・翌日の岐阜城へ退く）将が本人を倒す一番手にならないよう、二人の将の刃を四割半に（旗本の侍と鉄砲は変えない）
    for (const u of g.units) if (u.name === '木造長政' || u.name === '百々綱家') { u.onWound = waitForGuard; if (!u._k02soft) { u._k02soft = true; u.dmg *= 0.45; } }
  }
  return g;
}
const waitForGuard = () => {};
// 後方へ離脱した負傷兵は、生きていても守りの戦力に数えない。
const guardStrength = (g, inside) => g.units.reduce((n, u) => n + (u.alive && !u.fleeing && !u.woundOut && !u.rearWound && !u.downed && !u.dying && !u.noTarget && (!inside || inside(u.pos)) ? 1 : 0), 0);

// ①が済むと、池田輝政は本陣を中洲の小屋場島へ移す（旗立ての松。南の筋は河田の浅瀬を歩いて渡る）
function moveHonjin(rt) {
  const g = rt.flags.honjin;
  if (!g || g.routed || rt.flags.honjinMoved) return;
  rt.flags.honjinMoved = true;
  makuUp = true;
  // 中洲の陣幕は南だけ口が開く。西から横切る旧経路では幕に九人が詰まった。
  const formation = g.formation;
  g.formation = 'column'; g.colW = 2;
  g.order = 'path'; g.path = [[HONJIN.x, HONJIN.z + 7], [-36 * WD, HONJIN.z + 7], [-60 * WD, 110 * WD], [-60 * WD, 40 * WD], [-60 * WD, 10 * WD], [ISLE.x + 16, 10 * WD], [ISLE.x + 16, ISLE.z]]; g.pathIdx = 0;
  g.onArrive = (q) => { q.order = 'hold'; q.formation = formation; q.anchor = { x: ISLE.x + 16, z: ISLE.z }; q.facing = Math.PI; seat(q.units.find((u) => u.name === '池田照政')); };
  // 11/18 22:10 UTC クラウド（持ち主 k02）：十×六・口四の幕に旗本二十人が入り切らず、口の前 (-40,10) で五〜九人が重なって止まった（act bot 6本に2本）。
  //   幕を十六×十に広げ、南の口を十にする（人数は変えない）
  rt.scene.add(jinmaku(rt.world, ISLE.x + 16, ISLE.z + 0.5, 16, 10, 10, { mon: 'ageha' }));
}
// 大塚権太夫は首を持って堤を登る所で飯沼長資に討たれた（笠松町無動寺に塚）。台詞だけでなく本当に倒れる
// 11/6 専門家の目：前は飯沼が村の奥に出た途端、離れた所の大塚がひとりでに倒れた。今は飯沼の手が大塚の手前に打って出て、二人が寄って一騎打ちで討つ。
//   一騎打ちが済むまで飯沼は討たれない（済む前に倒れると話が逆になる）。時間で省かず、二人が寄るまで待つ
const waitForDuel = () => {};   // 共通の手傷退却で一騎打ちの相手を失わない
function otsukaTick(rt, C) {
  const F = rt.flags, H = F.hitotsu;
  const u = H && H.units.find((q) => q.name === '大塚権太夫');
  // 大塚は一柳の手の内で戦う（馬で逃げる敵を北の端まで追って、手から百五十歩も離れていた。11/6 流し）
  // 一騎打ちの前に大塚が雑兵に討たれて一騎打ちの無い回があった（11/6 夜の流し）。済むまで大塚は倒れない
  if (u && u.alive && !F.otsukaDone) { u.invuln = true; u.onWound = waitForDuel; }
  if (u && u.alive && !F.otsukaDone && H.count) {
    const c = H.center();
    if (Math.hypot(u.pos.x - c.x, u.pos.z - c.z) > 35 || (u.target && u.target.fleeing)) { u.target = null; u.moveTo = { x: c.x, z: c.z }; }
  }
  if (F.otsukaDone && F.iinumaOut) { iinumaTick(rt, C); return; }
  if (!F.iinumaOut || F.otsukaDone) return;
  const ig = C.groups.find((q) => q.name === '飯沼長資の手');
  const iu = ig && ig.units.find((q) => q.alive && q.name === '飯沼長資');
  // 新手の組が作られる途中は、将がまだ見つからなくても一騎打ちを終わらせない。
  if (!ig || (ig._dpFill && !iu)) return;
  const end = () => {
    F.otsukaDone = true; F._k02IiT = rt.t;
    if (u) { u.onWound = null; u.invuln = false; }
    if (iu) { iu.onWound = null; iinumaTick(rt, C); }
    for (const g of [ig, H]) if (g && g._k02Duel) {
      g.noAI = g._k02Duel.noAI; g.focus = g._k02Duel.focus;
      g._k02Duel = null; g.order = 'attack'; g.dest = null;
    }
  };
  if (!u || !u.alive || !iu) {
    // 将が既に倒れていた場合も、討死を待つ米野の段を止めない。
    if (!iu && ig.units.some((q) => q.name === '飯沼長資' && !q.alive)) F.iinumaDown = true;
    end(); return;
  }
  iu.invuln = true; iu.onWound = waitForDuel;
  // 家や柵で二人が寄れない時は一騎打ちを打ち切り、実際の戦いに戻す。
  // 本人が米野に着くまでは進めず、討死を時間だけで作らない。
  const p = rt.player?.u?.pos;
  if (rt.t - F.iinumaOut > 75 && p && Math.hypot(p.x - YONENO.x, p.z - YONENO.z) < 40) {
    end();
    rt.say('飯沼長資', '邪魔が入ったか。米野はまだ渡さぬ！', 3);
    return;
  }
  const gap = Math.hypot(u.pos.x - iu.pos.x, u.pos.z - iu.pos.z);
  // 家並みや柵を挟んだ近さだけでは討ち取らない。互いに刃が届く側へ出てから決着する。
  if (gap <= 6 && !rt.army.wallBetween(u.pos, -1, iu.pos, false)) {
    end();
    u.invuln = false; u.hp = 0; rt.army.kill(u, iu);
    rt.say('飯沼長資', '大塚とやら、討ち取った！　次は誰じゃ', 3.4);
    return;
  }
  // 中間点へ隊を寄せるだけでは、隊列の別の位置にいる二人が出会わない。
  // 通常の戦術判断で持ち場へ戻されないよう、既存の目標攻撃で互いへ寄せる。
  // 壁や川の当たりと経路は通常どおり使い、接近するまで討死を省略しない。
  for (const g of [ig, H]) {
    if (!g._k02Duel) g._k02Duel = { noAI: g.noAI, focus: g.focus };
    g.noAI = true; g.order = 'attack'; g.dest = null; g.onArrive = null;
  }
  ig.focus = u; H.focus = iu;
  iu.target = u; u.target = iu;
}

// 11/19 06:50 UTC クラウド（持ち主 k02）：描かずの足跡で、一騎打ちの後の飯沼は本人の八歩先で味方の足軽に討たれ、本人の手柄（飯沼を討ち取った）が
//   一度も出なかった（act bot「簡単すぎる・もっと強い奴と斬り合いたい」）。一騎打ちの後は飯沼を本人の手でだけ討てる強い相手にする
//   （命を二倍・味方の刃は甲冑で弾く）。本人が四十歩より遠いまま二十秒、または一騎打ちから九十秒たてば、味方の刃も通す（段を止めない）
const iiOk = (u) => !!(u && u.alive && !u.gone && u.name === '飯沼長資');   // 持ち続けた将が、外されて別の兵に使い回されていないか
const iinumaFall = (rt) => (src) => {
  const iu = rt.army.units.find((q) => q.alive && q.name === '飯沼長資');
  if (!iu || !(src && src.isPlayer)) return;
  iu.invuln = false; iu.onWound = null; iu.hp = 0; rt.army.kill(iu, src);
};
function iinumaTick(rt, C) {
  const F = rt.flags;
  if (F.iinumaDown) return;
  // 12/12 クラウド（持ち主 k02・重さ）：全兵の毎コマの探しをやめ、見つけた将を持ち続ける（探し直しは半秒に一度・guideTick と共用）
  if (!iiOk(F._k02iiU) && !(F._k02iiT > rt.t)) { F._k02iiT = rt.t + 0.5; F._k02iiU = rt.army.units.find((q) => q.alive && q.name === '飯沼長資') || null; }
  const iu = iiOk(F._k02iiU) ? F._k02iiU : null;
  if (!iu) {
    // 討死の通知が先に失われても、実際に倒れた飯沼を待ち続けない。生成中は待つ。
    const g = C.groups.find((q) => q.name === '飯沼長資の手');
    if (g && !g._dpFill && g.units.some((q) => q.name === '飯沼長資' && !q.alive)) F.iinumaDown = true;
    return;
  }
  // 味方にも討てるようになった後も、討死の確認は続ける。
  // 12/19 15:15 UTC クラウド（持ち主 k02・米野の段の長さ）：act bot --mobile 1502 の足跡で、本人が命五割で退いた間に飯沼が札を外れ（_k02IiFree）、
  //   そのあと本人の四十〜五十m 先を六十秒うろつき、印も消えて本人は村の前で立ったまま（米野の段 二百二十九秒）。札が外れた後も、
  //   本人の八十m 内なら飯沼は本人へ寄って斬り掛かる（強さ・命・数は変えない・下の印も残す）。?k1219ip=0 で前
  if (F._k02IiFree) {
    const P2 = rt.player.u;
    // 12/25 06:10 UTC クラウド（持ち主 k02・act bot --mobile 0542 の足跡 258〜574秒）：札の外れた飯沼が本人の七十八m 東 (-142,-113) で的だけ持って三百秒動かず、
    //   本人は村の前 (-220,-108) で敵0 のまま立ち、米野の段が刻切れまで続いた（討9）→ 刃の届く間合いより遠い間は、的でなく本人の所へ馬を進める（上の k1224im と同じ・?k1225if=0 で前）
    if (!K1219IP_OFF && P2 && P2.alive && !iu.fleeing && Math.hypot(P2.pos.x - iu.pos.x, P2.pos.z - iu.pos.z) < 80) {
      if (!/[?&]k1225if=0\b/.test(globalThis.location?.search || '') && Math.hypot(P2.pos.x - iu.pos.x, P2.pos.z - iu.pos.z) >= (iu.mounted ? 9 : 6)) { iu.target = null; iu.atk = null; iu.moveTo = { x: P2.pos.x, z: P2.pos.z }; if (iu.group) { iu.group.noLone = true; iu._loneTo = null; iu._loneHome = null; } }
      else { iu.target = P2; iu.moveTo = null; }
    }
    // 12/24 04:55 UTC クラウド（持ち主 k02・act bot --mobile 0443 の足跡）：札の外れた飯沼が味方を追って本人の九十五m 東 (-125,-126) へ離れ、本人は村の前 (-220,-108) で
    //   八十秒立ったまま（段の敵は本人の二十五m 外で味方の刃を四分・k1224fg なので味方も討たず、米野の段が三百十秒）→ 八十m より遠ければ本人の方へ馬を戻す（強さ・命・数は同じ・?k1224ii=0 で前）
    else if (!/[?&]k1224ii=0\b/.test(globalThis.location?.search || '') && P2 && P2.alive && !iu.fleeing) { iu.target = null; iu.moveTo = { x: P2.pos.x, z: P2.pos.z }; }
    return;
  }
  if (!iu._k02Tough) { iu._k02Tough = true; iu.maxHp *= 2; iu.hp = iu.maxHp; }
  const P = rt.player.u, far = !P || !P.alive || Math.hypot(P.pos.x - iu.pos.x, P.pos.z - iu.pos.z) > 40;
  if (!far) F._k02IiNear = rt.t; else if (F._k02IiNear == null) F._k02IiNear = rt.t;
  if (rt.t - (F._k02IiT ?? rt.t) > 90 || rt.t - F._k02IiNear > 20) {
    F._k02IiFree = true; iu.invuln = false; iu.onWound = null; iu._k780cap = null;
    return;
  }
  // 11/21 18:55 UTC クラウド kaito2（持ち主 k02）：invuln だけだと敵探し（nearestEnemy）から外れ、本人の狙いにも bot の「敵が寄った」にも入らず、
  //   act bot で毎回「飯沼長資の印に着いても6秒なにも起きない」（描かずの足跡：191〜231秒、飯沼が二〜七歩先にいても敵無し）。狙える札 allyOk を付ける（刃は onWound で本人の物だけ通す）
  // 一騎打ちの間は同じ処理を使い回し、毎コマ関数を作らない。
  iu.invuln = true; iu.allyOk = true; iu.onWound = F._k02IiFall || (F._k02IiFall = iinumaFall(rt));
  // 12/27 クラウド（持ち主 k02・紙 docs/specs/k02_iinuma_ally_1227.md）：allyOk で味方の刃も通り（mayWound）、onWound は命の下限でしか呼ばれないので、
  //   味方の足軽が飯沼を命一まで削り、飯沼は甲冑のまま一人で逃げて本人の百八十m 先で消えた（act bot --mobile 0312-2：手柄 名0・飯沼の heroDmg 0）。
  //   札のある間は本人でない刃・矢玉を通さない（共通の傷の上限の口 heroFinishCap の _k780cap を借りる・札が外れたら外す・?k1227ia=0 で前）
  if (!K1227IA_OFF) iu._k780cap = F._k02IiCap || (F._k02IiCap = (a, s2) => (s2 && s2.isPlayer ? a : 0));
  // 飯沼は本人へ馬を寄せて名乗り、斬り掛かる（間合いの外で立ち尽くさない）
  // 11/19 08:05 UTC クラウド kaito2（持ち主 k02）：act bot 6本に2本、本人が飯沼の手に一太刀三十余りずつ斬られ倒れて任務失敗（215・243秒）。
  //   刃を弱めても huntPlayer の付け替えと食い違って効かなかったので、本人の命が四割を切ったら飯沼の手は四秒だけ七歩引いて構え直す
  //   （十四秒に一度まで。本人に息を整える間を残す。強さ・命・数は変えない）
  // 11/19 09:05 UTC クラウド kaito2（持ち主 k02）：それでも act bot 3本に2本、命四割から侍の一太刀三十六で二太刀に倒れた（172〜199秒・飯沼の手168）→ 五割を切ったら八秒引く（十二秒に一度まで）
  const low = P && P.alive && P.hp < P.maxHp * 0.5;
  // 11/21 18:45 UTC クラウド kaito2（持ち主 k02・K582 の関所）：act bot で毎回「飯沼長資の印に着いても6秒なにも起きない」（262秒）＝この引きの八秒。
  //   引く時に飯沼が一言かけ、引いて三秒の後に本人がなお四歩内へ詰めて来たら引きを切り上げて受けて立つ（息を整えるかは本人が選ぶ）
  if (low && !(F._k02IiBackCd > rt.t)) {
    F._k02IiBack = rt.t + 8; F._k02IiBackCd = rt.t + 12; F._k02IiBackT0 = rt.t;
    rt.say('飯沼長資', '息が上がったか。整えて参れ', 2.6);
  }
  if (F._k02IiBack > rt.t && P && rt.t - F._k02IiBackT0 > 3 && Math.hypot(P.pos.x - iu.pos.x, P.pos.z - iu.pos.z) < 4) {
    F._k02IiBack = rt.t; rt.say('飯沼長資', 'よう来た！', 2);
  }
  if (F._k02IiBack > rt.t && P) {
    for (const v of iu.group ? iu.group.units : [iu]) if (v.alive && !v.fleeing && Math.hypot(v.pos.x - P.pos.x, v.pos.z - P.pos.z) < 9) {
      const dx = v.pos.x - P.pos.x, dz = v.pos.z - P.pos.z, d = Math.hypot(dx, dz) || 1;
      v.target = null; v.atk = null; v.aiT = 0.5; v.moveTo = { x: P.pos.x + dx / d * 7, z: P.pos.z + dz / d * 7 };
    }
    if (iu.group && iu.group.focus === P) iu.group.focus = null;
    return;
  }
  if (!far && !iu.fleeing) {
    // 12/24 16:40 UTC クラウド（持ち主 k02・米野の段の本人の討ちの揺れ）：act bot --mobile 描かず 1629 の足跡で、一騎打ちの後の飯沼が本人の十七〜二十四m 先の
    //   家並みの陰で的（target）だけ持って寄らず、本人も命百・速0 のまま九十秒（札が外れる k02IiFree の九十秒まで米野の段 討12 のまま）。
    //   刃の届く間合い（馬九m・徒六m）より遠い間は、札の外れた後と同じく本人の所へ馬を進めて寄る（強さ・命・数は同じ・?k1224im=0 で前）
    //   あわせて、旗本の尽きた将を味方の隊の後ろへ下げる共通の口（K468・army_think）を飯沼の手には掛けない（1640 の足跡：命十二で本人の二十二m 先へ下がり続けた）
    const gap = Math.hypot(P.pos.x - iu.pos.x, P.pos.z - iu.pos.z);
    if (!K1224IM_OFF && iu.group) { iu.group.noLone = true; iu._loneTo = null; iu._loneHome = null; }
    if (!K1224IM_OFF && gap >= (iu.mounted ? 9 : 6)) { iu.target = null; iu.atk = null; iu.moveTo = { x: P.pos.x, z: P.pos.z }; }
    else { iu.target = P; iu.moveTo = null; }
    if (!F._k02IiCall) { F._k02IiCall = true; rt.say('飯沼長資', 'そこの者、名のある者と見た。勝負！', 3); }
  }
}

// 飯沼長資の手は米野村の家並みの間から、大塚権太夫のいる堤の側へ打って出る（大塚が村の近くにいる時は、その手前の家の陰から）
function iinumaFrom(rt) {
  const u = rt.flags.hitotsu && rt.flags.hitotsu.units.find((q) => q.name === '大塚権太夫');
  const vx = YONENO.x - 14, vz = YONENO.z - 16;   // 米野の家並みの中ほど（setup の village）
  if (!u || !u.alive || Math.hypot(u.pos.x - vx, u.pos.z - vz) > 130) return { x: YONENO.x - 10, z: YONENO.z - 14 };
  const dx = vx - u.pos.x, dz = vz - u.pos.z, d = Math.hypot(dx, dz) || 1, k = Math.min(12, d) / d;
  // 一柳の手が渡河に遅れても、飯沼を川や中洲へ出さない。北岸から迎えに出る。
  return { x: u.pos.x + dx * k, z: Math.min(GUARD.z - 8, u.pos.z + dz * k) };
}

// 11/6 kaito の目「主人公が島で動けないのに、米野も新加納も味方だけで済んで勝ち」：段は本人が着いて戦った時だけ済む。
//   止まっていても時間で次の段へ進めず（idleAdvance・max）、斬り合いの段は本人が段の場所の r の内にいる時だけ済む
// 小屋場島：本人が着いても、味方の備が二つ島へ渡り揃うまで（四十秒まで）は北の筋へかからない（一人で北岸の鉄砲の前へ出ない）
function island(step) {
  mine(step, 9);
  const t = step.tick;
  step.tick = (rt, C, m, ctx, el, dt) => {
    if (!t(rt, C, m, ctx, el, dt)) return false;
    const F = rt.flags, n = [F.mine, F.nagayoshi, F.asano, F.hitotsu].filter((g) => g && g.count && Math.hypot(g.center().x - ISLE.x, g.center().z - ISLE.z) < 26).length;
    if (n < 2 && !C.waitSaid) { C.waitSaid = true; rt.say('一柳直盛', '島で備を揃えよ。揃うたら北の筋へかかる', 3.4); }
    return n >= 2 || el - C.arrT > 40;
  };
  return step;
}
// 浅瀬の両の縁に立てた瀬踏みの竹（一柳の手が道案内で立てた目印。白い布を結ぶ）。どこが渡れるかを字でなく絵で見せる（kaito の目：どこが浅瀬か画面で分からない）
function fordStakes(W) {
  const pole = new THREE.CylinderGeometry(0.035, 0.05, 2.6, 5).translate(0, 1.3, 0);
  const rag = new THREE.PlaneGeometry(0.34, 0.16).translate(0.19, 2.35, 0);
  const poles = [], rags = [], wakes = [];
  // 11/19 クラウド19（川の間近の見回り：流れに立つ竹の根元に水が何も起きず、水面に刺した棒に見えた）：水に立つ竹だけ、根元に白い泡と下手へ伸びる引き波を一枚。
  const wake = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const ray = new THREE.Raycaster(), rayDown = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0);
  const waterMeshes = (W.def.streams || []).map((st) => st.mesh).filter(Boolean);
  for (const m of waterMeshes) m.updateMatrixWorld(true);
  for (const f of FORDS) for (const [pts, w] of [[KISO_S, 18], [KISO_N, 17]]) {
    let zc = 0; for (let i = 0; i < pts.length - 1; i++) if (f.x >= pts[i][0] && f.x <= pts[i + 1][0]) zc = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * (f.x - pts[i][0]) / (pts[i + 1][0] - pts[i][0]);
    for (const sx of [-1, 1]) for (let dz = -w; dz <= w; dz += 3.4) {
      // 川床が平らな幅（w - 6）の内へ、竹のばらつき分も含めて収める。
      // 前の w - 5 では列の内側が水深約一歩となり、白布を頼りに進んでも止まった。
      const x = f.x + sx * (f.w - 6.5) + Math.sin(dz * 1.7) * 0.3, z = zc + dz, y = W.heightAt(x, z) - 0.25, lean = Math.sin(dz * 2.3 + sx) * 0.08;
      poles.push(pole.clone().rotateZ(lean).translate(x, y, z));
      rags.push(rag.clone().rotateY(Math.sin(dz) * 0.8).rotateZ(lean).translate(x, y, z));
      // 水面は描いた川の面へ上から当てて取る。
      rayDown.set(x, W.heightAt(x, z) + 6, z); ray.set(rayDown, DOWN); const hit = ray.intersectObjects(waterMeshes, false)[0];
      if (hit && hit.point.y > W.heightAt(x, z) - 0.3) wakes.push(wake.clone().scale(3 + Math.sin(dz * 3.1) * 0.5, 1, 1.15).translate(x - 1.05, hit.point.y + 0.16, z));   // 波で上下する水面に沈まない高さ
    }
  }
  const g = new THREE.Group();
  g.add(new THREE.Mesh(mergeGeometries(poles), litWood({ color: 0x8a7a4a })));
  g.add(new THREE.Mesh(mergeGeometries(rags), new THREE.MeshLambertMaterial({ color: 0xe8e2d0, side: THREE.DoubleSide })));
  for (const m of g.children) m.castShadow = true;
  if (wakes.length) {
    // 泡の絵：竹の根元（+x）に白い弧、下手（-x）へ二筋の細い引き波がほどける。一枚の絵を全部の竹で使い回す（描く回数一つ）。
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; const c = cv.getContext('2d');
    const gr = c.createRadialGradient(104, 32, 2, 104, 32, 14); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gr; c.fillRect(84, 12, 40, 40);
    for (const sy of [-1, 1]) for (let k = 0; k < 48; k++) {
      const t = k / 48, x = 100 - t * 96, y = 32 + sy * (4 + t * 16) + Math.sin(k * 1.7) * 1.5;
      c.fillStyle = `rgba(255,255,255,${(0.85 * (1 - t)).toFixed(2)})`; c.beginPath(); c.arc(x, y, 3.6 - t * 2.2, 0, 6.29); c.fill();
    }
    const m = new THREE.Mesh(mergeGeometries(wakes), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -60 }));
    m.renderOrder = 6; g.add(m);
  }
  return g;
}

// 道の詰まりは経路側で直す。経過時間で本人の到着や一騎打ちを省略しない。
function mine(step, r, inside, retreated) {
  step.idleAdvance = false; step.max = 1e9;
  step.noHardCap = true; step.limit = Infinity;   // 共通の四分・七分の時間送りも使わない
  // 守将が退いた段は離脱中の負傷兵を待たない。本人の到着と退却の知らせは省かない。
  if (r) { const t = step.tick; step.tick = (rt, C, ...a) => { const ok = t(rt, C, ...a), p = rt.player.u.pos; return (retreated ? !!rt.flags[retreated] : ok) && (inside ? inside(p) : Math.hypot(p.x - C.at.x, p.z - C.at.z) < r); }; }
  return step;
}
// 二人以下の組は共通の段判定では済みになる。一騎打ちと飯沼本人の討死は人数と別に待つ。
// 12/27 04:30 UTC クラウド（持ち主 k02・03:40 の【未】一騎打ちの前に飯沼の手が組ごと崩れ、米野の段が飯沼の出と同じ秒に明けた）：描かずの足跡（_k02_iitrace3）で、
//   本人が米野の十八m 内に着いた 138秒に後の寄せ二つ（浅野の声・飯沼の手）が一度に出て「まだ来る寄せ」が尽き、本人が道中で決めの数を討っていたので
//   共通の段の決め（k1489_task の taskStep）が、この段の済み（百々の退き・一騎打ち・飯沼の討死）を待たずに次の段へ進めた（段5 へ 139秒・一騎打ち0・飯沼の手は
//   段の外で noRout を失い head で崩れて二百m 先で消えた）→ 米野の段に fin89 を付け、済みはこの戦の tick だけで決める（佐和山・今福と同じ型・負けの刻は前のまま・?k1227yf=0 で前）
const K1227YF_OFF = typeof location !== 'undefined' && /[?&]k1227yf=0\b/.test(location.search);
function yoneno(step) {
  mine(step, 50, null, 'yonenoBroke');
  if (!K1227YF_OFF) step.fin89 = true;
  const tick = step.tick;
  step.tick = (rt, C, ...a) => {
    const done = tick(rt, C, ...a);
    // 12/19 23:20 UTC クラウド（持ち主 k02・米野の段の本人の討ち 1〜2）：act bot --mobile 描かずの足跡 2316 で、本人が村の六十m 手前を歩く間に
    //   米野の鉄砲組（十八）が味方の刃で八割を失って崩れ、本人が着いた時は逃げる背中だけ（段③ 百四十九秒で討2）。
    //   → 米野の敵の組に共通の口（army_combat strike の npcTakeMult・鳥取と同じ）を付け、本人が村の五十五m より遠い間は本人でない刃を三割五分、
    //   着いてからこの段で六人討つまでは六割に。本人の刃・本人が受ける刃・数・強さは同じ。?k1219yf=0 で前
    if (!K1219YF_OFF) {
      const P = rt.player.u.pos, far = Math.hypot(C.at.x - P.x, C.at.z - P.z) >= PACE_NEAR;
      const hold = far ? 0.35 : rt.stats.kills - (rt.flags.k02YonK0 ?? rt.stats.kills) < 6 ? 0.6 : null;
      for (const g of C.groups) if (g && g.team === 1) g.npcTakeMult = hold;
    }
    // 共通の戦闘判定は三人になると不退転を外す。飯沼の討死までは毎回戻す。
    if (!rt.flags.iinumaDown) {
      const g = C.groups.find((q) => q.name === '飯沼長資の手');
      if (g) { g.noRout = true; g.morale = 100; }
    }
    // 12/12 14:20 UTC クラウド k02 持ち主（okashii_1000_tokugawa T66「『百々綱家の隊を追い払う』が二百二十秒続き冷める」）：
    //   段の中の山（大塚が討たれ飯沼が本人へ向く・飯沼の討死）ごとに右上の任務を今やる事へ書き換える。段・数・強さは変えない（?k1212mt=0 で前）
    if (!K1212MT_OLD) {
      const F = rt.flags;
      const t = !F.otsukaDone ? null : !F.iinumaDown ? '飯沼長資を討ち取れ' : !F.yonenoBroke ? '村の前の百々綱家の旗本を崩せ' : null;
      if (t && F._k02YoT !== t) { F._k02YoT = t; rt.obj('dp', t, 'main'); }
    }
    // 12/12 21:55 UTC クラウド k02 持ち主（act bot --mobile 描かずの足跡 2134-2）：百々が退き（本人は村の四十歩内まで来た）飯沼も討たれた後、
    //   本人が退く旗本の一人を東の浅瀬（x+113）まで三百m 追い、村の五十歩へ戻るまで段が二百秒余り続いた（314→540秒）。
    //   百々の退きは本人の到着を条件にしているので、三つが済めば村へ戻らせず段を閉じる（?k1212yr=0 で前）
    const end = (!K1212YR_OFF && rt.flags.yonenoBroke && rt.flags.otsukaDone && rt.flags.iinumaDown) || (done && !!rt.flags.yonenoBroke && !!rt.flags.otsukaDone && !!rt.flags.iinumaDown);
    if (end) for (const g of C.groups) if (g && g.team === 1) g.npcTakeMult = null;   // 段の後へ倍を持ち越さない
    return end;
  };
  return step;
}
// 砦は木戸を入って守備の八割を崩せば取れる。柵の向こうや戦場の端に
// 残った数人、戦えない負傷兵を探し続けて段が止まらないようにする。
function fort(step) {
  mine(step, 30, inFort);
  const tick = step.tick;
  step.tick = (rt, C, ...a) => {
    if (tick(rt, C, ...a)) return true;
    if (!inFort(rt.player.u.pos) || C.later.length || C.pend?.length || !C.nTot) return false;
    // 12/27 19:35 UTC クラウド（持ち主 k02・act bot 1925 の砦の段の本人の討ち 0〜1）：本人が木戸へ着くまでに味方の刃0.3 で殿が二割を切っていると、
    //   木戸の内へ入った途端に崩れて退き、本人が一人も斬らずに段が済んでいた → 崩す前に、本人がこの段で四人討つか内へ入って二十秒は斬り合わせる
    //   （数・刃・兵の出し入れは同じ。残りを討ち尽くせば下の元の済みのまま・?k1227fk=0 で前）
    { const F = rt.flags; if (!K1227FK_OFF && !(!K1227FH_OFF && rt.player?.u && rt.player.u.hp < rt.player.u.maxHp * 0.5) && F.k02FortInT != null && rt.stats.kills - (F.k02FortK0 ?? rt.stats.kills) < 4 && rt.t - F.k02FortInT < 20) return false; }
    const left = C.groups.reduce((n, g) => n + (g.routed ? 0 : guardStrength(g, defendingFort)), 0);
    if (left > C.nTot * 0.2) return false;
    for (const g of C.groups) if (g.count) {
      g.fleeDir = { x: 0, z: -1 }; g.fleeSet = true;
      g.noRout = false; g.order = 'retreat'; g.morale = 0;
    }
    return true;
  };
  return step;
}
// 味方の備は本人と一緒に進む（主人公だけが先に一人で走らない・本人の居ない所で味方だけが攻め落とさない。九4・一5）
//   段が始まると味方は隊のまま一斉に段の場所へ押し出す（本人が先に一人で走らない）。本人が遠い間は斬り合いを浅くし（傷を与える力を下げ）、
//   本人の居ない所で味方だけが敵を崩し切らない。本人が着けば本気でかかる
const PACE_NEAR = 55;
// 11/19 クラウド k365-cloud-09（30秒の写真 874×402：中洲の本人の周りに味方2〜3人。描かずで数えると30m 内に93人いるが全部本人の後ろ＝カメラの背中側）：
//   ①中洲へ渡る段と②の始めの休みの間は、四つの備を本人の十八〜二十四歩先の左右（横に十四歩まで開く）に置き、本人と並んで川を押し渡らせる（数は変えない）
function crossFriends(rt) {
  const F = rt.flags, D = F.dp, C = D && D.on ? D.cur : null;
  // 11/28 07:00 UTC クラウド k02 持ち主：続きの段（K652）の段1（閻魔堂の殿）でもこれが動き、四隊を北の柵の口へ毎秒 move させ、k652Escort が毎秒 attack に戻す
  //   → 号令が一秒ごとに入れ替わって合図待ち（signalWait）が切れず、兵が砦の前で20秒以上立ち尽くした（act bot ★★4回・(-91,-195)・(-82,-160)）。続きの段では動かさない
  // 12/27 06:25 UTC クラウド（持ち主 k02・12/26 19:15 の［未］段2 で本人が柵の口に着く 91〜95秒に十五m 内の味方〇〜三人）：描かずの足跡（浅野の兵の一人ずつ）で、
  //   隊の速さは 5.4 なのに兵は皆 歩み sp2.3・駆けの上限 run4.2 のまま、持ち場の十七〜四十m 後ろを北の筋の中で一秒二m 足らずで歩いていた
  //   （柵の口の二十m 内で並べを延ばす直しも試したが、隊の芯の遅れは変わらず＝根は兵の駆けの上限）
  //   → 段2 の渡りの並べの間、本人の十二m より後ろの兵は駆けの上限を六に（小谷・鳶ノ巣と同じ u._catchRun の型。兵の数・強さ・出し入れは同じ。並べが切れたら戻す・?k1227cr=0 で前）
  const crOn = !K1227CR_OFF && !!C && D.i === 2 && k02X2On(rt) && !F.ending;
  // 12/28 11:25 UTC クラウド（持ち主 k02・⑥の写真 0200 と描かずの足跡 POSLOG 1115 三本の画面の内の味方の数）：砦の段（段4）の頭、本人が米野から新加納の木戸へ
  //   百三十m を一秒五m で駆ける間、本人の二十五m 内の味方が三〜十六人・画面の内の味方〇〜八人が二十〜六十秒続き、野に本人一人が写った（隊の持ち場は本人の四m 後ろの
  //   左右で隊は 5.2 で追うが、兵は駆けの上限 run4.2 のまま＝段2 と同じ根）→ 段2 の渡りと同じ型で、砦の段で本人が木戸の四十m より遠い間、本人より十二m 余り
  //   木戸から遠い兵は駆けの上限を六に（兵の数・強さ・出し入れ・持ち場は同じ・本人が木戸の四十m 内に入れば戻す・?k1228fr=0 で前）
  const pp0 = rt.player?.u?.pos;
  const frOn = !K1228FR_OFF && !!C && D.i === 6 && !F.ending && !!pp0 && Math.hypot(pp0.x - FORT_GATE.x, pp0.z - FORT_GATE.z) > 40;
  if (crOn || frOn || F.k02CrOn) {
    const pp = pp0;
    const pg = frOn ? Math.hypot(pp.x - FORT_GATE.x, pp.z - FORT_GATE.z) : 0;
    for (const g of [F.mine, F.nagayoshi, F.asano, F.hitotsu]) if (g && g.units) for (const u of g.units) {
      if (!u.alive || u.isPlayer) continue;
      const on = crOn && pp && u.pos.z > pp.z + 4 && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) > 12
        || frOn && Math.hypot(u.pos.x - FORT_GATE.x, u.pos.z - FORT_GATE.z) > pg + 12 && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) > 12;
      if (on) { if (u._k02run0 == null) u._k02run0 = u.run || 0; u.run = Math.max(u._k02run0, 6); u._catchRun = 6; }
      else if (u._k02run0 != null) { u.run = u._k02run0; u._k02run0 = null; u._catchRun = 0; }
    }
    // 足跡 1125 三本で兵の駆けの上限だけでは本人の二十五m 内が 1〜17 人のまま（隊の要が徒の 3.6 で歩み、兵はその要の後ろの持ち場へ寄るだけ）→ 砦の段の間は要も駆け足六まで出す（g.footRunCap・k06 と同じ型）
    for (const g of [F.mine, F.nagayoshi, F.asano, F.hitotsu]) if (g) { if (frOn) { if (g._k02frCap === undefined) g._k02frCap = g.footRunCap ?? null; g.footRunCap = 6; } else if (g._k02frCap !== undefined) { if (g._k02frCap == null) delete g.footRunCap; else g.footRunCap = g._k02frCap; delete g._k02frCap; } }
    F.k02CrOn = crOn || frOn;
  }
  if (!C || (D.i > 1 && !k02X2On(rt)) || F.ending || F.k652m === 'on' || (rt._k02cross = (rt._k02cross || 0) - 0.05) > 0) return;
  rt._k02cross = 1;
  const p = rt.player.u.pos, to = D.i === 0 ? ISLE : GATE;
  const L = Math.hypot(to.x - p.x, to.z - p.z) || 1, ux = (to.x - p.x) / L, uz = (to.z - p.z) / L;
  [F.mine, F.nagayoshi, F.asano, F.hitotsu].forEach((g, k) => {
    if (!g || !g.count || g.routed) return;
    const side = [-14, -6, 6, 14][k];
    let ahead = Math.min(L, k % 2 ? 18 : 24);   // 足軽は本人より遅いので、先へ十八〜二十四歩
    // 12/26 08:10 UTC クラウド（持ち主 k02・⑥ 渡りの写真で味方が画に居ない）：描かずの足跡で、本人は四隊の八十m 後ろ（z 196）から出るのに、
    //   段1 が始まる十秒目から行き先を本人の十八〜二十四歩先へ置くので、先に川へ寄っていた四隊が本人の方へ六〜十二m 後ろへ歩き戻り（10〜16秒）、
    //   本人に追い越されてからは川の中で追い付けず、渡りの間ずっと本人の十〜二十m 後ろ（カメラの背中側）に居た
    //   → 本人より先に居る隊は後ろへ戻さず、そのまま川へ向けて歩みで進み（本人が追い付く）、追い越された隊だけ駆けて先へ回る（数・強さは同じ・?k1226xa=0 で前）
    let sp = 5.4;
    if (!K1226XA_OFF) {
      if (g._k02sp == null) g._k02sp = g.speed || 2.2;
      const c = k02Core(g), proj = (c.x - p.x) * ux + (c.z - p.z) * uz;
      if (proj > ahead + 4) { ahead = Math.min(L, proj + 8); sp = (!K1226MH_OFF && rt.player.u.mounted) ? 5.4 : Math.max(2.2, Math.min(g._k02sp, 3)); }
      // 12/26 18:55 UTC クラウド（持ち主 k02・⑥ 40秒の写真で本人が南の筋の真ん中に一人・味方は二十m 先の岸に並ぶ）：描かずの足跡（前15m の味方の数）で、
      //   徒歩の本人は二十三〜四十三秒の二十秒間、前十五m に味方が〇〜二人。四隊は本人の六十〜百二十m 先を歩みで先に川へ入り、岸で待っていた
      //   → 段1（南の筋）で徒歩の本人の時、三十m より先に居る隊はその場で待ち、本人が三十m 内へ来てから先を歩みで渡る（数・強さ・兵の出し入れは同じ・?k1226wt=0 で前）
      if (!K1226WT_OFF && !rt.player.u.mounted && D.i === 0 && proj > 30) { ahead = proj; sp = 0.8; }
    }
    // 12/26 13:30 UTC クラウド（持ち主 k02・⑥ 馬の本人の25秒の写真で味方が画に居ない）：描かずの足跡（rank 4＝馬上）で、本人は一秒十五m で四隊を追い越して
    //   四十一秒に中洲 (-89,4) へ着き、四隊は十四〜三十四m 後ろ。①先に居る隊を歩み（二・二）にしていたので馬の本人にすぐ抜かれる ②本人が中洲を越すと
    //   向きが裏返って左右の持ち場が入れ替わり、西の手勢と東の一柳が川の中で互いの列を横切った（41秒）
    //   → 馬の本人の時は先に居る隊も駆けて先へ（5.4）、左右の開きは渡りの向き（北）に決めて裏返らない（数・強さ・兵の出し入れは同じ・?k1226mh=0 で前）
    let x = K1226MH_OFF ? p.x + ux * ahead - uz * side : p.x + ux * ahead + side; const z = K1226MH_OFF ? p.z + uz * ahead + ux * side : p.z + uz * ahead;
    // 12/26 19:05 UTC クラウド（持ち主 k02・⑥ 渡りの写真で本人の周りに味方が少ない）：描かずの足跡で、段2 の北の筋で浅野と一柳の芯が本人の二十一〜四十三m 後ろを
    //   一秒一・五〜二m でしか進まなかった。左右の開き ±14 で行き先の x が −110・−82＝浅瀬（x −96・脛の床は ±10、±14 で深み）の縁に出て、隊の半分が深みに掛かっていた
    //   → 行き先が川の筋（南の筋・北の筋）の中の時は、芯を浅瀬の真ん中の ±5 に寄せる（並びの順は同じ。岸の上は今まで通り。数・強さは同じ・?k1226fd=0 で前）
    if (!K1226FD_OFF && (distToPolyline(x, z, KISO_S) <= 16 || distToPolyline(x, z, KISO_N) <= 15)) x = FORDS[0].x + Math.max(-5, Math.min(5, x - FORDS[0].x));
    // 12/25 22:30 UTC クラウド（持ち主 k02・⑥ 25秒の写真で本人が一人で川を渡る）：描かずの足跡（_k02_gtrace）で、池田長吉と浅野の備は渡りの三十〜四十秒に
    //   芯が一歩も進まなかった＝毎秒五m 先へ置き直す行き先を groupSignal が新しい下知とみなし、合図の聞き分け待ちを掛け直していた（砦の段の k02Move と同じ根）
    //   → 渡りの行き先の置き直しも k02Move で同じ下知の続きにする（数・強さは同じ・?k1225cx=0 で前）
    if (K1225CX_OFF) { g.order = 'move'; g.dest = { x, z }; } else k02Move(g, x, z);
    g.speed = K1226XA_OFF ? Math.max(g.speed || 0, 5.4) : sp; g.onArrive = null;   // 走る本人に遅れない
    if (!g.anchor) g.anchor = { x, z }; else { g.anchor.x = x; g.anchor.z = z; }
  });
}
// 12/26 07:50 UTC クラウド（持ち主 k02・⑥ 段2 の写真で本人が一人で柵へ向かい、描かずの足跡 _k02_gtrace で北の筋の渡りの 76〜91秒に四隊の要が中洲の北の縁 z −3〜−9 に
//   据わったまま・本人が柵に着いた 91秒に四隊は三十七〜七十八m 後ろ）：段2 の渡り（北岸が崩れる前・本人が柵の口の二十m より南の間）も段1 と同じく、
//   四隊を本人の十八〜二十四歩先の左右に置いて並んで北の筋を押し渡らせる。柵の口の二十m 内からは今まで通り（数・強さは同じ・?k1226x2=0 で前）
function k02X2On(rt) {
  const F = rt.flags, D = F.dp, p = rt.player?.u?.pos;
  return !K1226X2_OFF && !!p && D?.on && D.i === 2 && !F.northBroke && p.z > GATE.z && Math.hypot(GATE.x - p.x, GATE.z - p.z) > 20;
}
// 11/21 クラウド k365-cloud-09（K582 の関所・act bot 3本に1本：砦の段で木戸を抜けた (-84,-174) で、命85から新加納の鉄砲組の弾 35・18・32・11 を二十秒で受けて倒れた）：
//   敵は弱めず（決まり）、砦の段で本人が鉄砲組の三十歩内にいて命が七割を切ったら、近い味方の二隊を本人と鉄砲組の間（本人の前四歩の左右）に立たせて弾を受けさせる
function k02GunShield(rt, C) {
  const F = rt.flags, P = rt.player?.u;
  if (!C || F.dp?.i !== 6 || !P?.alive) { F.k02Shield = null; return; }
  const gg = C.groups.find((q) => q.name === '新加納の鉄砲組');
  const gc = gg && !gg.routed && gg.count ? gg.center() : null;
  const d = gc ? Math.hypot(gc.x - P.pos.x, gc.z - P.pos.z) : 1e9;
  if (!gc || d > 30 || (P.hp >= P.maxHp * 0.7 && !F.k02Shield)) { F.k02Shield = null; return; }
  if (P.hp >= P.maxHp * 0.85) { F.k02Shield = null; return; }
  const ux = (gc.x - P.pos.x) / (d || 1), uz = (gc.z - P.pos.z) / (d || 1), f = Math.min(4, d * 0.5);
  if (!F.k02Shield) F.k02Shield = [F.mine, F.nagayoshi, F.asano, F.hitotsu].filter((g) => g && g.count >= 3 && !g.routed)
    .map((g) => { const c = g.center(); return { g, dd: Math.hypot(c.x - P.pos.x, c.z - P.pos.z) }; }).sort((a, b) => a.dd - b.dd).slice(0, 2).map((o) => o.g);
  F.k02Shield.forEach((g, k) => {
    const s = k ? 3 : -3, x = P.pos.x + ux * f - uz * s, z = P.pos.z + uz * f + ux * s;
    g.order = 'hold'; g.dest = null; g.onArrive = null; g.speed = Math.max(g._k02sp || 2.2, 5.4);
    if (!g.anchor) g.anchor = { x, z }; else { g.anchor.x = x; g.anchor.z = z; }
  });
}

// 12/19 04:55 UTC クラウド（持ち主 k02・関所の砦の段 味方100m 6）：描かずの足跡で、砦の段の初め三十秒は四隊の要（anchor）が一歩も進まなかった。
//   paceFriends が毎秒、走る本人の後ろの左右へ行き先を置き直し、三m を越えて動くたびに groupSignal が新しい下知の合図とみなして
//   signalWait（合図の聞き分け待ち）を掛け直していた → 既に move で進む隊の行き先の置き直しは同じ下知の続きとして合図を重ねない。?k1219mv=0 で前
function k02Move(g, x, z) {
  const cont = !K1219MV_OFF && g.order === 'move' && g.dest && g.signalOrder === 'move';
  g.order = 'move'; g.dest = { x, z };
  if (cont) { g.signalDestX = x; g.signalDestZ = z; }
}
// 12/19 07:20 UTC クラウド（持ち主 k02）：描かずの足跡で、砦の段に隊の真ん中（g.center）が南の川べり（z 0〜−40）へ引かれていた＝手当てに下がった兵（woundOut・rearWound）
//   が手当ての場から二百m 余り歩いて戻る間も真ん中に数え、木戸の前で組む兵が四十m 内にいても『隊が遅れた』とみなして持ち場の置き直しが揺れた
//   → 段の歩みの判定は、手当てに下がった兵・逃げる兵・倒れた兵を除いた立って戦う兵の真ん中で見る（居なければ今まで通り）。?k1219gc=0 で前
const _k02c = { x: 0, z: 0 };
function k02Core(g) {
  if (K1219GC_OFF) return g.center();
  let x = 0, z = 0, n = 0;
  for (const u of g.units) if (u.alive && !u.isPlayer && !u.woundOut && !u.rearWound && !u.fleeing && !u.downed) { x += u.pos.x; z += u.pos.z; n++; }
  if (!n) return g.center();
  _k02c.x = x / n; _k02c.z = z / n; return _k02c;
}
// 12/26 15:15 UTC クラウド（持ち主 k02・⑥ 米野の段と砦の段の始めに本人が一人で野を駆ける〔85秒・284秒の写真〕）：描かずの足跡（_k02_gtrace FROM=100）で、
//   米野の段の126〜141秒に四隊は号令 move・歩み5.4 のまま一秒一〜一・五m しか進まず、本人との間が三十五m→百m に開いた。
//   元は全戦共通の『遠くの隊はかかれまでは歩み』（kakare.js の kakareCap）と隊の待ち（marchPace の徒3.6・遅れ待ち）＝木崎原・小谷と同じ u._catchRun を使う：
//   北岸が崩れた後の段（立て直し・米野・砦）で、本人の三十m より遠い味方四隊の兵は駆け足 5.2、隊の要も g.footRunCap 5.2 まで出す（近づけば元へ。数・強さは同じ・?k1226cr=0 で前）
function k02CatchRun(rt, dt) {
  if (K1226CR_OFF || (rt._k02cr = (rt._k02cr || 0) - dt) > 0) return;
  rt._k02cr = 0.5;
  const F = rt.flags, P = rt.player?.u, D = F.dp;
  const on = !!P?.alive && D?.on && F.k652m !== 'on' && !F.ending && ((D.i === 2 && F.northBroke) || (D.i >= 3 && D.i <= 6));
  [F.mine, F.nagayoshi, F.asano, F.hitotsu].forEach((g, k) => {
    if (!g || !g.units) return;
    const c = on && g.count && !g.routed ? k02Core(g) : null;
    const far = !!c && Math.hypot(c.x - P.pos.x, c.z - P.pos.z) > 30;
    if (far) g.footRunCap = 5.2; else if (g.footRunCap === 5.2) g.footRunCap = 0;
    for (const u of g.units) {
      if (!u.alive || u.isPlayer) continue;
      const run = far && !u.fleeing && !u.woundOut && !u.rearWound && !(u.target && u.target.alive) && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 30;
      if (run) u._catchRun = 5.2; else if (u._catchRun === 5.2) u._catchRun = 0;
      // 12/26 23:35 UTC クラウド（持ち主 k02・22:55 の【未・次の手】砦の段の初めに四隊が六十〜百五十m 後ろ）：描かずの足跡（_k02_gtrace2）で、駆け足の印 5.2 の付いた
      //   足軽・鉄砲の歩みが 3.8〜3.9 で頭打ち。共通の上限（army_move の vmax＝min(5.2・_catchRun, u.run×1.05)）で兵の走り u.run 4.0〜4.3 に縛られ、5.2 が効いていなかった
      //   → 駆けて追う間だけ u.run を 5.0 まで上げ（元は u._k02run に持ち、止めれば戻す）、印どおり 5.2 で追わせる（共通の部品・数・強さは同じ・?k1226rn=0 で前）
      if (!K1226RN_OFF && !u.mounted) {
        if (run && u._catchRun === 5.2 && (u.run || 4.5) < 5) { if (u._k02run == null) u._k02run = u.run || 4.5; u.run = 5; }
        else if (!run && u._k02run != null) { u.run = u._k02run; u._k02run = null; }
      }
    }
  });
}
function k02RestWade(rt) {
  if (K1226RW_OFF) return;
  const F = rt.flags;
  [F.mine, F.nagayoshi, F.asano, F.hitotsu].forEach((g, k) => {
    if (!g || !g.count || g.routed) return;
    const c = k02Core(g);
    if (c.z <= NORTH.z + 6) return;
    if (g._k02sp == null) g._k02sp = g.speed || 2.2;
    g.order = 'move'; g.dest = { x: GATE.x + (k - 1.5) * 6, z: NORTH.z + 5 }; g.onArrive = null; g.speed = Math.max(g._k02sp, 5.4);
  });
}
function k02RestGather(rt) {
  if (K1219RG_OFF) return;
  const F = rt.flags, p = rt.player.u.pos, L = Math.hypot(FORT_GATE.x - p.x, FORT_GATE.z - p.z) || 1, ux = (FORT_GATE.x - p.x) / L, uz = (FORT_GATE.z - p.z) / L, a = Math.min(45, L * 0.5);
  [F.mine, F.nagayoshi, F.asano, F.hitotsu].forEach((g, k) => {
    if (!g || !g.count || g.routed) return;
    if (g._k02sp == null) g._k02sp = g.speed || 2.2;
    const s = [-15, -5, 5, 15][k], gc = g.center();
    if (!g.anchor) g.anchor = { x: gc.x, z: gc.z };
    k02Move(g, p.x + ux * a - uz * s, p.z + uz * a + ux * s); g.speed = Math.max(g._k02sp, 5.4); g.onArrive = null; g.paceFree = true; g.seekRange = 12;
    for (const u of g.units) if (u.alive && !u.isPlayer && u.target && !u.atk && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) > 12) { u.target = null; u.watch = null; }
  });
}
function paceFriends(rt, dt) {
  const F = rt.flags, C = F.dp && F.dp.on ? F.dp.cur : null;
  if (!C || !C.at || C.s.kind !== 'fight' || F.k652m === 'on' || (rt._k02pace = (rt._k02pace || 0) - dt) > 0) return;
  rt._k02pace = 1;
  const p = rt.player.u.pos, P0 = rt.player.u, near = Math.hypot(C.at.x - p.x, C.at.z - p.z) < PACE_NEAR;
  const friends = [F.mine, F.nagayoshi, F.asano, F.hitotsu];
  for (let k = 0; k < friends.length; k++) {
    const g = friends[k];
    if (!g || !g.count || g.routed) continue;
    if (F.dp.i !== 6) g.paceFree = false;
    // 11/18 04:10 UTC クラウド：act bot「8分で4人」＝味方の討ち取り227・本人4。味方の備が本人の前の敵を先に斬り尽くす。
    //   本人が段に着いた後の味方の刃を1.1→0.85に（味方は守り1.5倍のままで押し勝つ。本人が斬る相手を残す）
    // 11/19 05:10 UTC クラウド kaito2（持ち主 k02）：act bot 3本のうち2本で砦の段の本人の討ち取り0（味方が木戸の内の殿を先に斬り尽くす）。
    //   砦の段は本人が木戸の内へ入るまで味方の刃を半分ほどに（数は変えない。入れば0.85）
    // 11/19 05:45 UTC クラウド kaito2（持ち主 k02）：0.5 でも act bot 3本に2本で砦の段の討ち取り0（段40〜58秒で殿が先に崩れる）→ 木戸の外の間は0.25
    // 11/19 08:45 UTC クラウド kaito2（持ち主 k02）：act bot 3本とも砦の段の本人の討ち取り0（足跡：本人が木戸の内へ入ると刃0.85の味方九十人が殿を先に斬り尽くす）。
    //   木戸の内へ入っても、本人がこの段で六人討つか入って四十秒までは0.25のまま（数は変えない）
    if (F.dp.i === 6 && F.k02FortK0 == null) F.k02FortK0 = rt.stats.kills;
    if (F.dp.i === 6 && inFort(p) && F.k02FortInT == null) F.k02FortInT = rt.t;
    // 12/13 00:40 UTC クラウド（持ち主 k02・関所の砦の段 斬0・二百十秒）：本人は木戸の前 z −272〜−285 で砦の内の縁（inFort）を出入りし、
    //   一秒ごとに弱めと号令（move⇔attack）が入れ替わって四隊は六十m 後ろで止まりがちだった → 一度木戸の内へ入れば、出入りしても内にいるとみなす。?k1213fg=0 で前
    const pIn = K1213FG_OFF ? inFort(p) : (inFort(p) || F.k02FortInT != null);
    // 12/27 20:15 UTC クラウド（持ち主 k02・act bot 2002 三本に一本 309秒に砦の段で倒れた＝段4 の討0・命100→0 を二十七秒、殿と鉄砲組だけに囲まれ味方の刃は0.25）：
    //   本人に斬らせるための弱め（fortHold）と殿を崩さない待ち（k1227fk）は、本人が命五割を切ったら外し、味方の刃を元へ戻して助けさせる（数・兵の出し入れは同じ・?k1227fh=0 で前）
    const pLow = !K1227FH_OFF && P0 && P0.hp < P0.maxHp * 0.5;
    const fortHold = F.dp.i === 6 && !pLow && (!pIn || (rt.stats.kills - F.k02FortK0 < 6 && rt.t - F.k02FortInT < 40));
    // 12/19 08:55 UTC クラウド（持ち主 k02・08:40 の［未］）：米野の段で遅れた隊を駆けて寄せる直し（?k1219ym）の後、act bot --mobile 一本ずつで
    //   本人の討ち 4・8・9（入り）／14・22・30（前）＝駆けて着いた四隊が刃0.85で村の前の敵を先に斬り尽くす → 米野の段は本人がこの段で六人討つまで
    //   味方の刃を0.5に（砦の段の fortHold と同じ型。数・本人の刃・寄せる動きは変えない）。?k1219yk=0 で前
    if (F.dp.i === 4 && F.k02YonK0 == null) F.k02YonK0 = rt.stats.kills;
    const yonHold = !K1219YK_OFF && !K1219YM_OFF && F.dp.i === 4 && rt.stats.kills - F.k02YonK0 < 6;
    const kitaHold = !K1224GK_OFF && F.dp.i === 2 && !F.northBroke && F.k02KitaArr != null && (K1225KE_OFF ? rt.stats.kills - F.k02KitaK0 < 4 && rt.t - F.k02KitaArr < 40 : !!F.k02KitaWait);   // 12/24 段2 の本人の討ち（北岸の段の kitaWait と同じ）
    g.dmgMult = !near ? 0.3 : fortHold ? 0.25 : (yonHold || kitaHold) ? 0.5 : 0.85;
    F.k02FortHold = fortHold;
    // 12/26 22:20 UTC クラウド（持ち主 k02・21:20 の【未・次の手】②）：描かずの足跡で砦の段の始め 186〜211秒、本人が木戸の南に十五秒立ち、
    //   四隊は六十〜九十m 後ろ。兵の歩みは駆け足でも息切れ fat 0.6〜0.9（米野の段から駆け通し・休みの寄せでまた上がる）で足が二〜三割落ちていた
    //   → 本人が木戸の内へ入るまで、本人の十四m より後ろの兵は息切れの鈍りを一割までに（八尾若江・関ヶ原と同じ共通の印 catchUp／_sqCatch。
    //   息の値・数・強さは変えない。内へ入れば外す）。?k1226ik=0 で前
    if (!K1226IK_OFF) {
      const ck = F.dp.i === 6 && !pIn;
      if (ck || g.catchUp) { g.catchUp = ck; for (const u of g.units) if (u.alive && !u.isPlayer) u._sqCatch = ck && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 14; }
    }
    if ((F.dp.i === 2 && F.northBroke) || (F.dp.i === 4 && F.k02March)) continue;
    if (k02X2On(rt)) continue;   // 段2 の渡りの間は crossFriends が本人と並べて押し渡らせる（12/26 k1226x2）
    if (g === F.hitotsu && F.iinumaOut && !F.otsukaDone) continue;   // 大塚と飯沼の一騎打ちの間は otsukaTick が動かす
    // 本人が隊より先へ出ている間は、隊は駆けて追いつく（米野・新加納へ主人公だけ一人で走っていた。11/6 夜の通し・九4）
    // 11/19 04:00 UTC クラウド kaito2（k365-cloud-09 の30秒の写真・act bot の足跡：段②の始め三十〜五十秒、本人は駆けて北の筋を渡り、
    //   四隊は十五〜二十歩後ろを歩いて本人の十二歩内の味方2人＝「大軍で川を押し渡る」画が無い）→北岸が崩れるまで渡りの間は十歩遅れたら駆けて並ぶ
    // 12/26 20:25 UTC クラウド（持ち主 k02・19:25 の［未］米野の段の始めに本人が一人で西へ駆ける）：描かずの足跡（兵ごと）で、段4 の 106〜146秒に
    //   本人の二十二m 内の隊は『遅れていない』とされ、号令 attack・持ち場は段の行き先（米野の村の百二十m 先）・歩み2.2 のまま這い、兵の行き先が
    //   五秒ごとに村と本人の脇を行き来した（106・116秒は attack、111・121秒は move）→ 米野の段は本人から十二m より離れれば遅れとみなし、
    //   本人の後ろの左右の持ち場へ駆けて付く（数・強さ・兵の出し入れは同じ・?k1226l4=0 で前）
    const lagD = F.dp.i === 2 && !F.northBroke && p.z > GATE.z + 6 ? 10 : (F.dp.i === 4 && !K1226L4_OFF) ? 12 : 22;
    const gc = k02Core(g), lag = Math.hypot(gc.x - p.x, gc.z - p.z) > lagD && Math.hypot(C.at.x - p.x, C.at.z - p.z) < Math.hypot(C.at.x - gc.x, C.at.z - gc.z);
    if (g._k02sp == null) g._k02sp = g.speed || 2.2;
    g.speed = lag ? Math.max(g._k02sp, 5.2) : g._k02sp;
    // 段の始めに分けた四つの持ち場を保つ。同じ一点へ戻すと、
    // 柵の口と木戸の内で百人余りが重なり、主人公の斬り込む道も塞ぐ。
    // 11/18 04:55 UTC クラウド（持ち主 k02・⑥写真 90秒「本人が一人で敵へ向かう」）：描かずの数えで段③の米野へ本人が先に駆け、
    //   四つの隊は三十〜六十歩後ろで道中の敵へ四十歩の内から散って寄り、本人の十歩内に味方が0の時が三十秒続いた。
    //   遅れた隊は持ち場を本人の四歩後ろの左右（十〜十七歩横・本人の前の敵を先に斬り尽くさない）に置き、寄る敵を十四歩内だけにして追いつく。追いついたら元の持ち場と四十歩へ戻す
    let x = C.at.x + (k - 1.5) * 6, z = C.at.z + (k % 2) * 5;
    //   （段②の渡河では本人が隊を待つので、後ろへ持ち場を置くと互いに待って二百四十秒止まった。米野の段④だけ）
    // 11/19 04:55 UTC クラウド kaito2（持ち主 k02）：描かずの足跡で、米野から砦への野（227〜268秒）に本人の十二歩内の味方0〜4が四十秒続いた
    //   （隊は砦の前へ向かうが本人より遅れ、本人が一人で木戸の前に着く）→ 砦の段も木戸の四十歩より手前では米野と同じく本人の後ろの左右について駆ける。
    //   木戸の四十歩内では元の持ち場（本人が木戸の前で隊を待つので、後ろへ置くと互いに待つ）
    const follow = lag && (F.dp.i === 4 || (F.dp.i === 6 && Math.hypot(p.x - FORT_GATE.x, p.z - FORT_GATE.z) > 40));
    if (follow) { const L = Math.hypot(C.at.x - p.x, C.at.z - p.z) || 1, ux = (C.at.x - p.x) / L, uz = (C.at.z - p.z) / L; const s = [-17, -10, 10, 17][k]; x = p.x - ux * 4 - uz * s; z = p.z - uz * 4 + ux * s; }
    // 12/27 19:30 UTC クラウド（持ち主 k02・act bot --mobile 1909-3「新加納の砦の木戸 180秒で最も近づけたのは184m」）：描かずの足跡（POSLOG 1918 三本）で、
    //   砦の段は本人が米野の残りの敵と斬り合う間に四隊だけが先に砦へ着き、刃0.3 でも三十〜三十六秒で殿を崩し、本人が百九十m 後ろ (-212,-100) のまま
    //   段が済んでいた（本人の居ない所で味方だけが攻め落とす＝k02 651行の決めに背く）→ 砦の段で本人が木戸の五十五m より遠く、隊が本人より
    //   二十m 余り砦の方へ先に居る間は、隊の持ち場を本人の十四m 先の左右に置き、本人と一緒に寄る（数・刃・兵の出し入れは同じ・?k1227fw=0 で前）
    const fwOn = g._k02fw = !K1227FW_OFF && F.dp.i === 6 && !pIn && !near && !follow && (!!g._k02fw || Math.hypot(C.at.x - gc.x, C.at.z - gc.z) < Math.hypot(C.at.x - p.x, C.at.z - p.z) - 20);   // 一度付けば本人が五十五m 内へ来るまで保つ（行き来しない）
    if (fwOn) { const L = Math.hypot(C.at.x - p.x, C.at.z - p.z) || 1, ux = (C.at.x - p.x) / L, uz = (C.at.z - p.z) / L; const s = [-17, -10, 10, 17][k]; x = p.x + ux * 14 - uz * s; z = p.z + uz * 14 + ux * s; }
    // 11/18 20:45 UTC クラウド kaito2（持ち主 k02）：段②で本人が柵の口の前（z −20〜−30）で味方二十〜四十人の真ん中に埋もれる。
    //   本人が柵の南にいる間、池田長吉と浅野の備は柵の口の左右二十歩の柵沿いに開いて柵越しに斬り合う（数は減らさない。手勢と一柳は口へ）
    const flank = F.dp.i === 2 && !F.northBroke && (k === 1 || k === 2) && p.z > GATE.z - 4;
    if (flank) { x = GATE.x + (k === 1 ? -20 : 20); z = GATE.z + 6; }
    // 11/19 07:05 UTC クラウド kaito2（持ち主 k02）：描かずの足跡で、柵の口と米野の村の前で本人の八歩内に味方が四十〜五十六人（四つの持ち場が本人の立つ所と重なり、
    //   本人が味方の背に埋もれる）→ 持ち場が本人の九歩内なら、本人から離れる向きへ九歩まで押し出す（数と向かう先は変えない）
    if (!follow && !flank) {
      const ax = x - p.x, az = z - p.z, ad = Math.hypot(ax, az);
      if (ad < 9) { const ux = ad > 0.5 ? ax / ad : (k < 2 ? -1 : 1), uz = ad > 0.5 ? az / ad : 0; x = p.x + ux * 9; z = p.z + uz * 9; }
    }
    g.seekRange = follow ? 14 : flank ? 18 : Math.max(g.seekRange || 0, 40);
    // 11/19 07:55 UTC クラウド kaito2（持ち主 k02）：描かずの足跡で、米野から砦への野に四隊の兵が持ち場（号令 attack）へ一秒に一〜三歩でしか寄らず
    //   （駆け足4.2なのに、斬り合いの構えのまま歩く）、本人が木戸に着く時に隊は五十〜八十歩後ろ → 砦の段で持ち場から三十歩より離れた隊は、
    //   渡河（crossFriends）と同じく号令 move で隊ごと駆けて持ち場へ寄る（六歩内の敵とは斬り合う。数・強さは変えない）。三十歩内で attack に戻す
    // 12/05 07:20 UTC クラウド kaito2（持ち主 k02）：05:55 の試し（段②も号令 move で駆けて寄る）は act bot 6本に2本倒れ枝に置いたのに main へ入っていたので戻した
    // 12/05 11:05 UTC クラウド k02 持ち主（描かずの数え _k02_grp：段②の七十〜百十秒、本人は柵の前 z −21〜−50 で十五歩内の敵六十〜百、
    //   四隊の真ん中は中洲 z −1〜+12 に残り、浅野の兵の三分の二は四秒に一歩も動かない＝号令 attack の構えのまま北の筋を渡らない）
    //   →北の筋を渡り切るまで（隊の真ん中が z −8 より南の間）だけ号令 move で駆けて渡る。渡れば attack に戻し柵の前では今まで通り斬り合う
    //   （05:55 の「段②を全部 move」は柵の前で斬らず倒れが出たので、渡りの間だけ）
    //   一度渡り切った隊は印を付けて move へ戻さない（真ん中が z −8 の前後を行き来して号令が move と attack を往復した・12/05 11:15 の数え）
    // 12/12 15:00 UTC クラウド（持ち主 k02）：K834 で次の行の『z −8』は倍（−8 * WD）にしたのに、渡り切った印の線だけ −8 のまま残り、
    //   隊の真ん中が北の筋の南の半ば（−8）に来た所で印が付いて号令が attack に戻り、川の中で構えのまま歩いていた → 同じ線（−8 * WD）に揃える
    // 12/26 19:15 UTC クラウド（持ち主 k02・⑥ 段2 で本人が柵の口に着く 91〜95秒に十五m 内の味方〇〜三人）：描かずの足跡で、四隊の兵が北の筋の北の縁 z −18〜−26
    //   （水の中）に八秒余り構えのまま留まった。北の筋は芯 z −15・半幅十一＝北の縁 z −26 なのに、渡り切った印が −8 * WD（−12.8＝筋の南の半ば）で付き attack へ戻っていた
    //   → 渡り切った印の線を北の縁（−16 * WD）に揃える（行き先 −26 * WD と数・強さは同じ・?k1226xn=0 で前）
    const xnZ = K1226XN_OFF ? -8 * WD : -16 * WD;
    if (F.dp.i === 2 && gc.z <= xnZ) g._k02xN = true;
    if (F.dp.i === 2 && !F.northBroke && !g._k02xN && p.z < -18 * WD && gc.z > xnZ) {
      k02Move(g, Math.max(-66 * WD, Math.min(-54 * WD, gc.x)), -26 * WD); g.speed = Math.max(g._k02sp, 5.4); g.onArrive = null;
      if (!g.anchor) g.anchor = { x: gc.x, z: gc.z };
      continue;
    }
    //   12/13 00:40 UTC：本人が木戸の内へ入った後も、六十m 後ろの隊は号令 attack の構えのまま一秒に一歩余りで這い、砦の斬り合いへ来なかった（描かずの足跡）
    //   → 持ち場から三十歩より離れた隊は、本人が内にいても駆けて寄る。砦の外の隊は先に木戸を抜けた所（FORT_ENTRY）へ。持ち場の三十歩内に一度入れば印を付けて move へ戻さない
    if (!K1213FG_OFF && F.dp.i === 6 && pIn && !follow && !g._k02fIn && Math.hypot(gc.x - x, gc.z - z) > 30) {
      const out = !inFort(gc);
      if (out) k02Move(g, FORT_ENTRY.x + (k - 1.5) * 3, FORT_ENTRY.z); else k02Move(g, x, z); g.speed = Math.max(g._k02sp, 5.4); g.onArrive = null;
      g.paceFree = !K1219TG_OFF;
      if (!g.anchor) g.anchor = { x: gc.x, z: gc.z };
      continue;
    }
    if (F.dp.i === 6 && pIn && !K1213FG_OFF) g._k02fIn = true;
    if (F.dp.i === 6 && !pIn && Math.hypot(gc.x - x, gc.z - z) > 30) {
      k02Move(g, x, z); g.speed = Math.max(g._k02sp, 5.4); g.onArrive = null;
      // 12/19 06:40 UTC クラウド（持ち主 k02・関所の砦の段で味方が来ない）：描かずの足跡（_k02_gtrace UDUMP）で、砦へ寄る四隊の兵の半ばが
      //   米野の残りの敵を二十〜五十m 先の的のまま追い・撃ち続け（持ち場から四十〜六十m 遅れ）、隊の歩み（marchPace）が遅れを待って要が一秒に一m しか進まなかった
      //   → 砦へ寄る間は寄る敵を十二歩内に絞り、十二歩より先の的は手放して隊へ戻る（数・強さは変えない）。?k1219tg=0 で前
      g.paceFree = !K1219TG_OFF;
      if (!K1219TG_OFF) { g.seekRange = 12; for (const u of g.units) if (u.alive && !u.isPlayer && u.target && !u.atk && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) > 12) { u.target = null; u.watch = null; } }
      if (!g.anchor) g.anchor = { x: gc.x, z: gc.z };
      continue;
    }
    // 12/19 08:40 UTC クラウド（持ち主 k02・関所の米野の段 斬0）：描かずの足跡（_k02_gtrace に立つ兵の真ん中を足した物）で、米野の段に本人が村へ駆けると
    //   四隊は号令 attack の構えのまま一秒に一m ほどで這い、持ち場（本人の後ろの左右）から五十〜六十m 遅れて四十秒余り本人の三十m 内に一人も来なかった
    //   → 米野の段も砦と同じく、本人に遅れて持ち場から三十m より離れた隊は号令 move で駆けて寄り、十五m 内に入るか追い付けば attack に戻す（数・強さは変えない）。?k1219ym=0 で前
    if (!K1219YM_OFF && F.dp.i === 4) {
      const dd = Math.hypot(gc.x - x, gc.z - z);
      if (dd > 30 && lag) g._k02yMv = true; else if (dd < 15 || !lag) g._k02yMv = false;
      if (g._k02yMv) {
        // 12/26 20:30 UTC 同：寄せの行き先が柵の北（本人の後ろの左右の北側）に出ると、浅野・一柳の兵が柵の西の半ば（x −110〜−120）に当たって
        //   一秒一m 足らずしか進まなかった → 本人が柵の口より西にいて、隊の真ん中から行き先への筋が北岸の柵を跨ぐ間は、行き先を柵の西の端の外
        //   （柵の南六m）に置いて回らせる（隊の真ん中が柵の南の時だけ・端を越えれば元の行き先・?k1226wc=0 で前）
        if (!K1226WC_OFF && p.x < GATE.x - 12 && gc.x > NORTH.x - 42 && gc.z > GATE.z && crossPal(gc, { x, z })) { x = NORTH.x - 54 - k * 2; z = GATE.z + 6; }
        k02Move(g, x, z); g.speed = Math.max(g._k02sp, 5.4); g.onArrive = null; g.paceFree = true; g.seekRange = 12;
        for (const u of g.units) if (u.alive && !u.isPlayer && u.target && !u.atk && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) > 12) { u.target = null; u.watch = null; }
        if (!g.anchor) g.anchor = { x: gc.x, z: gc.z };
        continue;
      }
    }
    g.paceFree = false;
    if (g.order !== 'attack' || !g.anchor || Math.hypot(g.anchor.x - x, g.anchor.z - z) > 1) {
      g.order = 'attack';
      if (!g.anchor) g.anchor = { x, z }; else { g.anchor.x = x; g.anchor.z = z; }
    }
  }
  // 隊の中心が遠くても、先頭の兵や直属の組が側にいれば合流済み。
  // 渡河で伸びた隊の平均位置だけで判定すると、援護を受けて戦う間も敵の当たりが弱いままになる。
  let alone = true;
  for (const u of rt.army.units) {
    if (!u.alive || u.gone || u.isPlayer || u.team !== rt.player.u.team || u.fleeing || u.noTarget || u.woundOut || u.rearWound || u.downed || u.dying || u.isCourier || u.civ) continue;
    if (Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 18 && !rt.army.wallBetween(p, -1, u.pos, false)) { alone = false; break; }
  }
  // 合流後まで七割引きにすると、守り手の斬り返しが弱くなり過ぎる。
  // 独りで先行した間の保護と北岸の鉄砲は変えず、隊で組んだ時だけ戻す。
  for (const g of C.groups) if (g && g.count && !g._k02fire) {
    // 目標の中心から遠くても、目前の敵と味方が組んでいれば通常の斬り合い。
    // 村へ向かう途中で戦線が東へ伸びた時まで、敵の打ち返しを四分の一にしない。
    const c = g.center(), engaged = near || Math.hypot(c.x - p.x, c.z - p.z) < 18;
    g.dmgMult = engaged && !alone ? 0.6 : 0.15;
    if (g._k02pScale != null) g.dmgMultPlayer = g.dmgMult * g._k02pScale;   // 砦の鉄砲組の本人への弾の倍を、刃の倍の変わりに合わせる
  }
  // 本人が遠い間は、段の後から来る敵（later）も出さない（本人の見ない所で一騎打ちや新手を済ませない）
  if (!near && C.later) { const el = rt.t - C.t0; for (const w of C.later) w.t = Math.max(w.t, el + 15); }
}

// 戦の真ん中の知らせを、本当に起きた事に合わせる（ok_gate の4。11/10 遊んだ：30 秒で名の無い組頭が倒れて「敵の大将を討った」、
//   ②の北岸の柵が崩れただけで「敵が総崩れ」。米野も新加納もまだ残っていた）
//   ・侍大将の討死は、名のある将（飯沼長資など）が本当に倒れた時だけ。名の無い組頭の死では出さない（b_osaka の quietSanada と同じ）
//   ・岐阜方の総崩れは米野が崩れてから（百々「岐阜へ退け」の後）。それまでは岐阜方の軍勢はまだ崩れていない
function quietCalls(rt) {
  for (const S of rt.sonae || []) {
    if (S._kwQuiet) continue;
    S._kwQuiet = true;
    const w = S.watch;
    S.watch = function () { const u = this.b && this.b.taishoU; if (u && u.name && u.name === this.taisho) return w.call(this); };
  }
  for (const G of rt.gunsei || []) {
    if (G._kwQuiet || G.team !== 1) continue;
    G._kwQuiet = true;
    const cb = G._checkBroken;
    G._checkBroken = function () { if (rt.flags.yonenoBroke) return cb.call(this); };
    // 岐阜方の備の横が空いた（東軍が回り込んだ）時に、共通の札は「敵が横から回り込む」と逆の意味で出る（11/10 遊んだ：②の 90 秒）。
    //   士気の削りはそのまま、知らせだけ出さない（共通の言い替えは real_common に書いた）
    G._flankLogged = { has: () => true, add() {}, delete() {}, *[Symbol.iterator]() {} };
  }
}

const k02_kawada = {
  // 身の回りの合戦の跡（timeslip_field.js）。河田・木曽川：八月末（今の九月末）の渡し。岸の葦と濡れた泥、渡った跡の矢と槍
  timeslip: {
    wet: 0.45, dust: 0.25, trample: 0.3, debris: 1.1, arrows: 1, reeds: 0.5,
    grass: 0x8a9a56, grassTints: [0xffffff, 0xe6e0b8, 0xc8cc98], grassH: 1.15, grassLift: 0.2, grassShape: 'blade', tallGrass: 0.9,
    flagColors: [0xe6dfcc, 0xcdac50, 0x5a4a3a],
  },
  spawn: { x: START.x + 2, z: START.z, heading: Math.PI },
  // 12/12 16時 クラウド持ち主：新加納の砦の井楼櫓の中は、本人が四十歩ほどに寄った時に一コマで組んでいた（描かずの通しの 457 秒に 97ms の引っかかり・
  //   buildInside 25ms）→ 本能寺・高遠と同じ nakaPre で読み込みの間に組む（naka.js nakaPrepare・?nonakapre で前）
  nakaPre: () => NAKA.list.map((I) => [I.x, I.z]),
  noWake: true,
  // 12/07 クラウドか K781：左右・奥の備（sayu_army.js）を布陣図（docs/fujin/k02_kawada.md）どおりに。
  //   河田の渡しで斬り合ったのは一柳・池田長吉・浅野・山内の手 × 北岸の鉄砲・木造長政・米野の百々綱家・飯沼長資・東の浅瀬の織田勢。
  //   池田輝政の本陣と二陣・三陣は南岸に、岐阜方の後詰と秀信の旗本は新加納の奥に立ったまま＝二線に立たせる。秀信が岐阜へ退いた後の締めは翼を立てない
  sayu: {
    on: (rt) => { const F = rt.flags; return !!F.dp?.on && !F.ending; },
    first: /一柳|池田長吉|浅野|山内|北岸|木造|百々|飯沼|浅瀬/,
    still: (name) => /輝政|照政|本陣|二陣|三陣|後詰|秀信/.test(name),
  },
  // 12/05 08:55 UTC クラウド k02 持ち主（描かずの足跡 _k02_more.mjs・既定の bot で段②が長引いた時）：二百秒を過ぎると表の塊の起こし（fujin_wake）が
  //   米野の西の備・岐阜方の後詰・北岸の備 東奥（持ち場は柵の口から六十〜百五十歩）を順に起こし、柵の内の本人の十五歩内に敵が百七〜百十五人
  //   （旗本は十余りなのに、米野と後詰の三組が九十余り）・味方は三人。起きた米野の組は段④の前に中洲まで来て斬り合っていた。
  //   段②が九十秒を越えて北岸が崩れていない間は、柵の口から五十歩より遠い岐阜方の塊をそれ以上起こさず持ち場に置く
  //   （九十秒までに起きた塊・数・強さは変えない。全部を北岸の崩れまで止めると act bot の米野の段の討ち取りが二十余り→一〜六に減った。崩れた後は今まで通り順に起きる）
  fujinWakeHold: (rt, g) => {
    const F = rt.flags;
    if (F.dp?.on && F.dp.i === 2 && F._k02s2T == null) F._k02s2T = rt.t;
    // 12/24 05:00 UTC クラウド（持ち主 k02・段2 の本人の討ち 0〜3）：act bot --mobile 描かず 0437・0444 の足跡で、本人が柵の際（z −50〜−61）に着く
    //   段の三十〜六十秒に、起きた木造の後備・岐阜方の後詰・旗本の後ろ（十五〜二十一人）が本人へ寄せ、命が三割〜0 まで落ちて退き、旗本を討てず討1〜2。
    //   → 柵の口から五十歩より遠い塊を起こさず持ち場に置くのを、段②の九十秒からでなく四十秒からに（数・強さ・崩れた後の起こしは同じ）。?k1224wh=0 で前
    if (g.team !== 1 || F.northBroke || F._k02s2T == null || rt.t - F._k02s2T < (K1224WH_OFF ? 90 : 40)) return false;
    let x = 0, z = 0, n = 0;
    for (const u of g.units) if (u.alive) { x += u.pos.x; z += u.pos.z; n++; }
    return n > 0 && Math.hypot(x / n - GATE.x, z / n - GATE.z) > 50;
  },
  // 11/19 K338（天王寺・岡山の物差し）：右上の地図を戻す。戦場の両岸の備まで入る半径
  mapBack: true, mapRange: 170,
  // 通し確認の画面を横切る長柄：手前で避けた槍を別の描画に残さず、落ち槍も視線を塞ぐ間だけ避ける。
  nearSpearBatchRadius: 10,
  nearGroundSpearRadius: 10,
  nearGroundSpearClearance: 3,
  // 11/19 クラウド（持ち主 k02）：米野の段の肩越しの写真で、すぐ脇の味方の長柄と旗竿が黒い斜めの棒になって画面の左上を塞いだ。視点の脇の柄と竿だけ描く間避ける（兵と当たりは残す）
  // 12/05 13:55 UTC クラウド k02 持ち主（⑥写真 151秒・米野の段）：四歩半より外の味方の長柄が画面の左を下から上まで斜めに割った。
  //   ほかの戦（大河内・稲生・志賀）と同じ十歩に広げ、画面の真ん中を上下につらぬく竿も描く間だけ避ける（樫井の型。兵と当たりは残す）
  nearLongWeaponRadius: 10,
  nearScreenSplitPole: true,
  // 12/05 20:25 UTC クラウド k02 持ち主（⑥写真 四十一秒・北岸の柵の前）：討たれた味方五、六人が柵の足元に一列に重なって寝た→大河内・田野と同じく討死の時だけ空いた半歩を探す（兵の数と当たりはそのまま）
  spreadFalls: true,
  // 渡河の下知はこの戦の九秒で出す。共通の十五秒の待ちを重ねて兵を止めない。
  prelude: false,
  // 共通の勝利札にも戦固有の締めを渡し、見出しを覆い隠さない。
  victoryTitle: '米野の戦い　勝ち',
  victoryCaption: '織田秀信は岐阜城へ退いた',
  // 段は本人の到着と戦いを待ち、長引いた時は共通の刻限で終える。
  // 11/22 クラウド（持ち主 k02・K582）：砦の段（dp.i 6）で命六割未満の本人が新加納の殿の一太刀（床で16〜20）に囲まれ倒れた（act bot 15本に2本）。
  //   長久手・戸次川と同じく、その間だけ一太刀の床を八割に（K360⑦ の下限まで。数・強さ・味方への刃は変えない）
  floorMult: (rt) => { const P = rt.player?.u; return rt.flags.dp?.i === 6 && P && P.hp < P.maxHp * 0.6 ? 0.8 : 1; },
  // 12/12 13:45 UTC クラウド（持ち主 k02）：act bot --mobile 395秒で倒れた（砦の段・囲まれた命33→0 を新加納の殿の足軽の一太刀20が四つ）。
  //   woundSoften が命四割未満で本人への刃を一割二分にしても、一太刀の床（足軽 命の五割×半分止まり×八割＝20）が打ち消していた。
  //   天王寺砦と同じく、命四割未満の間だけ床の半分止まりを四分の一止まりに（足軽の一太刀は10ほど。命四割以上・数・強さ・味方への刃は変えない・?k1212fl=0 で前）
  floorGmMin: (rt) => { const P = rt.player?.u; return !K1212FL_OLD && P && P.hp < P.maxHp * 0.4 ? 0.25 : 0.5; },
  minutes: 25,
  // 12/28 14:40 UTC クラウド（持ち主 k02・act bot 0955 の★★「436秒・印『持ち場』に着いて6秒何も起きない」）：着いた時の段の様子を bot の記録へ（遊びは変えない）
  arriveNote(b) {
    const F = b.flags, D = F.dp, C = D?.cur, u = b.player?.u;
    if (!C || !u) return '';
    const live = (C.groups || []).reduce((n, g) => n + (g && !g.routed ? g.units.filter((q) => q.alive && !q.gone).length : 0), 0);
    return `段${D.i} 内${inFort(u.pos) ? 1 : 0} 生${live}/${C.nTot || 0} 討${b.stats.kills - (F.k02FortK0 ?? b.stats.kills)} 入${F.k02FortInT != null ? Math.round(b.t - F.k02FortInT) : '-'} 待${F.k02AwaitWave ? 1 : 0} 済${F.ending ? 1 : 0} 場${Math.round(C.clearT || 0)} 後${(C.later?.length || 0) + (C.pend?.length || 0)} 印${b.markers.map((m) => m.id).join(',')}`;
  },
  depth: kawadaDepth,   // 陣立て（army_depth.js）：河田の本物の隊の後ろと翼に、福島・黒田・細川・秀信の備（k02_kawada/tosen.js）
  reserveDmgMult: 0.5,   // 11/18 クラウド（持ち主 k02）：新手が段の場所の内でだけ駆けるようにした後、act bot が「無傷で二十二人」と三度言った（命の最少80）ので 0.35→0.5（共通の既定と同じ）。11/14 クラウド：共通の待つ備の新手（既定 0.7・騎馬で一太刀60）が米野の段で倒れの傷の一番（215）だった
  // 隊の中心だけ歩けても横に並ぶ兵が深みへ出る。両岸に隊幅分の余白を残す。
  // 渡河中の厚みは、始めからいる一柳・池田・山内の手で保つ。
  reserveOk: (rt, p, foe) => {
    if (distToPolyline(p.x, p.z, KISO_S) <= 28 || distToPolyline(p.x, p.z, KISO_N) <= 27) return false;
    if (!foe) return true;
    // 独自の置き場判定があると共通の「行き先より遠くへ新手を置かない」が働かない。
    // 川から離れただけの新手を追って米野・木戸から遠ざからないよう、今の守りの周囲だけに置く。
    const D = rt.flags.dp, C = D?.on && D.cur;
    if (!C || C.s.kind !== 'fight' || !C.at || Math.hypot(p.x - C.at.x, p.z - C.at.z) > 55) return false;
    // 守将が退いた後に新しい守りを増やさない。米野では村の東の戦線に寄せ、
    // 家並みの裏や村から五十五歩離れた新手へ戦いが流れ続けるのを防ぐ。
    if (D.i === 2 && rt.flags.northBroke || D.i === 4 && rt.flags.yonenoBroke) return false;
    // 11/18 08:10 UTC クラウド（持ち主 k02）：飯沼が討たれた後も村の北東（本人から三十歩）に新手が四十九〜六十八人湧き続け、本人は百二十秒それと斬り合い、
    //   村の前で構える百々の旗本（崩れの判定の相手）に一度も届かなかった（描かずの数え・段③が二百四十秒）。飯沼の後は新しい新手を置かず、残る相手を百々の旗本にする
    if (D.i === 4 && rt.flags.iinumaDown) return false;
    if (D.i === 4) return p.x >= YONENO.x - 4 && Math.hypot(p.x - YONENO.x, p.z - YONENO.z) <= 28;
    // 北岸と砦の新手は守りの内側。柵の外へ新しい戦線を増やして入口から引き離さない。
    if (D.i === 2) return insideNorthGuard(p);
    if (D.i === 6) return inFort(p);
    return true;
  },
  // 11/18 クラウド（持ち主 k02）：米野の段で村の前に並べた待つ備は、本人が村の四十五歩の内へ来るまで駆け出さない（堤の上で新手と斬り合い続けて村へ着けなかった）
  reserveRelease: (rt) => yonenoNear(rt),
  //   前を埋める備（本人の正面四十五歩に湧く新手）も同じ間は出さない。村の前の百々・鉄砲・待つ備が正面の層になる
  frontFillWhen: (rt) => yonenoNear(rt),
  lethal: { max: 2, firstAt: 200, gap: 120 },   // 命懸けの戦場（docs/lethal_howto.md）。11/9 二巡（徳川D）：既定では北の筋で bot が十七分止まった。弱める
  fearKind: { kind: '渡河', note: '浅瀬で足を取られ、対岸の鉄砲に撃たれる', w: { losses: 1.4, flank: 1.2 }, line: '川の中で止まるな！' },
  battleDialogue: true,   // 11/8 critic60 二5：音の無い所で誰が何を言ったか分からなかった。台詞を字でも出す（八秒の間引き・三枠は共通）
  nearbyAllySignLimit: 0,   // 11/8 critic60 五2：味方の頭上の白い小さな丸（意味の分からない印）を出さない
  allVisibleFoeSigns: true,   // 河田の通し：密集した敵も、隣の▼との重なりだけで所属印を消さない
  foeSignOnePerCell: true,   // 11/18：ただし同じ升（24px）に重なる×は一つに畳む（団子に見えた・K_misekake 河田30/150）
  enemySignMinPixels: 28,   // 共通の十七画素への縮小後も、敵の▼を読める大きさに保つ（確認表の九3）
  // 通しの三・四周目：目前の将や命中時の赤い印が画面を覆う。読める下限を残し、拡大後も三十四画素に収める。
  foeSignMaxPixels: 34,
  enemySignMaxPixels: 34,
  noHatamotoMass: true,   // 確認表の四1・十二2：定義した備とは別に、勝敗と兵数に入らない旗本の大群を自動追加しない
  noTaishoGuard: true,   // 共通の武将護衛は小さな兵の輪も自動追加する。各将の旗本はこの戦の隊に定義済みなので重ねない
  nameTagLimit: 12,   // 名のある将を二枚の枠で隠さない。重なりと遮蔽物の判定は共通の名札処理を使う
  // 12/12 10:40 UTC クラウド k02 持ち主（okashii_1000_tokugawa T64「任務は『百々綱家の隊を追い払う』なのに、名札は前の任務の『木造長政』」）：
  //   北岸が崩れて岐阜へ退く木造長政（翌日も城を守るので生きて退く）の名を、米野の段では出さない。米野が崩れた後の百々綱家・飯沼長資も同じ。
  //   討死した将の灰色の札（亡骸）はそのまま出す（?k1212nt=0 で前）
  hideNameTag: (u, rt) => {
    if (K1212NT_OFF || !u?.alive) return false;
    const F = rt?.flags;
    return !!F && (u.name === '木造長政' && F.northBroke || (u.name === '百々綱家' || u.name === '飯沼長資') && F.yonenoBroke);
  },
  // 12/26 17:55 UTC クラウド k02 の持ち主（act bot 1507 の553秒・1550 の629秒：続きの段の町口の槍組・竹藪の脇の鉄砲が端の外 (-137,-450)・(-46,-460) に出て
  //   端 (-137,-399)・(-46,-399) へ一息で戻された）：新しい組を端の群れ・陣へ移す時のずれを持ち場から測り、生まれた所（boundedFrom で端の三十m 内）との差だけ外へずれた。
  //   伏見・諏訪原・小田原・賤ヶ岳・天王寺と同じ共通の spawn_hide.js の f11Edge（このコマに出た兵の真ん中から測る）を入れる。数・強さは同じ・?f11edge=0 で前
  f11Edge: true,
  stageGoalsOnly: true,   // 右上の目標は四つの段だけ（「敵を何人討つ」で埋めない。物差し三の1・11/6）
  goalsVisibleRows: 4,   // 共通画面の一件表示で隠さず、①〜④を始まりから全部並べる（確認表の九1・良い所を残す）
  dpNoMark: true,         // 行き先の印と別に「敵の組・士気」の札を重ねない（五1・五3）
  noPursuit: true,        // 11/10 遊んだ：北岸と米野が崩れるたび「手勢、追撃」と出て備が散る。照政の下知は「深追いはするな」（段ごとに隊で進む）
  // 見出しの札は終わりと討ち取りだけ（「敵の隊が崩れた」「一騎打ち」「敵将が倒れた」や段の見出しは案内の字。物差し五の1・11/6 流しで八つ出ていた）
  bannerAllowed: (rt, t) => rt.over || !!rt.flags.ending || /討ち取|討死/.test(t),
  world: {
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物
    // 11/18 クラウド（持ち主 k02・物差し③幟の林）：六人に一人の幟では、渡しの口と米野の押し合いが細い点の並びで大軍に見えなかった。
    //   天王寺と同じく無名の足軽・鉄砲の二人に一人を幟に（人数は同じ）。浅瀬の細い筋を隊が渡るので備の四角（blockForm）は入れない
    noboriBand: 2,
    // 11/18 03:55 UTC クラウド（持ち主 k02）：描かずの数えで、敵が本人へ振った刃が一戦で一度も当たらなかった（突いて横へ動くだけで反撃が空を切る）。
    //   田野・大河内と同じく、振りかぶった後も本人へ向き直り、本来の間合いで槍を当てる（命や一太刀は増やさない）
    closeCombatAssist: true,
    seed: 1600822,
    time: 'morning',
    mist: true,          // 渡ったのは八月二十二日の明け方（米野で組み合ったのは昼）
    groundHalf: Math.round(290 * WD),
    moveLim: Math.round(250 * WD),
    paths: [ROUTE],
    height,
    moveWay: kawadaWay,
    // 11/22 クラウド k02 持ち主（act bot --mobile 121秒★★：一柳直盛の後ろの備 7人が中洲の西 (-48,3) で attack のまま、浅瀬の回り道の同じ一点を返され重なって止まる・qualityAbstract6・行き先2種）：
    //   遠い兵が回り道の点を受けた時は、持ち場の番号でずらす（箕作・伊賀と同じ farSpread 'all'）
    farSpread: 'all',
    // 遠くの味方が攻撃の持ち場で止まった時も、重なりを解く。
    farSeparateIdleAttackAllies: true,
    // surfaceDrop を負に：水面を掘った芯より少し上へ（浅瀬は脛まで水に浸かる。深みは背より深い）
    // w は流れの半幅。前の 13・11 は二筋が重なり、中洲が浅瀬の所にしか出ていなかった。半幅 8・7 で二筋の間に中洲（小屋場島）が川に沿って続く
    streams: [{ pts: KISO_S, w: 12, depth: 2.4, fords: FORDS, levelAt: LEVEL }, { pts: KISO_N, w: 11, depth: 2.3, fords: FORDS, levelAt: LEVEL }, ...(V1KW ? [{ pts: SAKAI, w: 8, depth: 0.45 }] : [])],
    waterSlow: true,
    tint(x, z, h, c) {
      if (distToPolyline(x, z, ROUTE) < 3 || (V1KW && x < -130 && z < -240 && distToPolyline(x, z, ROAD2) < 2.4)) { c.setRGB(c.r * 0.5 + 0.2, c.g * 0.5 + 0.17, c.b * 0.5 + 0.12); return; }
      const dk = distToPolyline(x, z, KISO);
      if (Math.abs(dk - 3) < 7) { c.setRGB(c.r * 0.4 + 0.36, c.g * 0.4 + 0.33, c.b * 0.4 + 0.26); return; }   // 中洲の白い砂と礫
      if (V1KW && x < -160 && z < -190 && distToPolyline(x, z, SAKAI) < 15) { c.setRGB(c.r * 0.45 + 0.3, c.g * 0.45 + 0.27, c.b * 0.45 + 0.21); return; }   // 境川の砂の河原
      if (dk < 40) { c.setRGB(c.r * 0.55 + 0.17, c.g * 0.55 + 0.15, c.b * 0.5 + 0.11); return; }   // 両岸の河原（礫と砂）
      if (dk < 48) { c.setRGB(c.r * 0.7 + 0.12, c.g * 0.7 + 0.1, c.b * 0.6 + 0.06); return; }
      c.setRGB(c.r * 0.7 + 0.2, c.g * 0.7 + 0.18, c.b * 0.5 + 0.05);   // 刈り入れ前の田
    },
    clear: (x, z) => distToPolyline(x, z, ROUTE) < 8 || Math.hypot(x - YONENO.x, z - YONENO.z) < 30 || Math.hypot(x - SHINKANO.x, z - SHINKANO.z) < 34 ||   // 11/10 クラウド：砦の柵の外を回る道（柵から五歩）に松が立ち、西の柵の外で十六分止まった
       Math.hypot(x - HONJIN.x, z - HONJIN.z) < 14 || (V1KW && x < -130 && z < -230 && (distToPolyline(x, z, ROAD2) < 7 || Math.hypot(x - KAWATE.x, z - KAWATE.z) < 24 || Math.hypot(x - TSUJI.x, z - TSUJI.z) < 18)),
    trees: 120,
    // 11/8 critic60 八1・九5：霧の中の松が平たい切り絵、島の松の幹が赤い棒を組んだように見えた。太い幹・ふぞろいの葉房に
    raggedPineCrowns: true, unevenCrowns: true, thickTrees: true,
    tufts: 2600,
    treeDensity: (x, z) => (distToPolyline(x, z, KISO) < 50 ? 0.9 : Math.abs(x + 80 * WD) > 90 * WD ? 0.7 : 0.15),
    groves: [{ x: 40 * WD, z: 70 * WD, r: 14, n: 14, kind: 'sugi' }, { x: -176 * WD, z: -74 * WD, r: 12, n: 12, kind: 'sugi' }, { x: ISLE.x + 10, z: ISLE.z, r: 2.5, n: 2, kind: 'matsu' }, { x: 30 * WD, z: 2 * WD, r: 10, n: 6, kind: 'matsu' }, ...(V1KW ? [{ x: TSUJI.x - 30, z: TSUJI.z - 14, r: 9, n: 14, kind: 'take' }, { x: TSUJI.x + 26, z: TSUJI.z - 24, r: 8, n: 12, kind: 'take' }, { x: TSUJI.x - 24, z: TSUJI.z + 22, r: 7, n: 9, kind: 'take' }] : [])],
    fleeOut: (x, z, team) => (team === 1 ? z < -240 * WD : z > 220 * WD),
    // 濃尾平野の真ん中。遠くの山は低く霞ませる（四方に大きな山がそびえて盆地に見えていた。11/6 kaito の目）
    mountainScale: 0.16, mountainHaze: 0.85,
    // 北の遠くに金華山の岐阜城（toku15 の 2：始まりから次の戦の城が見える）
    farCastle: { a: Math.PI - 0.22, d: 560, s: 1.3, tiers: 4 },
  },

  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    makuUp = false;
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの踏み荒らした地面・倒れた槍と旗・季節の草（def.timeslip）
    yield 1; const W = rt.world, F = rt.flags;
    // 敵は信長の孫の織田秀信の家中。木瓜の旗を桐や永楽銭に替えない（battle.js の noOda は world と同じ配列）
    if (rt.army.noOda) rt.army.noOda[1] = 'oda';
    installTosen(rt, rt.flags.k02t0 = {});
    F.ek = 0; F.ak = 0; F.ending = false; F.begun = false;
    // 北岸と米野の守将の名は物見で知れていた（右上の目標が「見えぬ敵の陣を物見する」に伏せられていた。十の1・11/6 写真で見た）
    yield 1; for (const n of ['木造長政', '百々綱家', '飯沼長資']) revealName(rt, n);
    // 北岸の柵（渡しの口は開いて通れる）と篝火、米野の村、新加納の砦の柵、南岸の池田の本陣
    try {
      rt.scene.add(palisade(W, [NORTH.x - 40, NORTH.z - 10, NORTH.x - 7, NORTH.z - 10], { h: 2.2, solid: true }));   // K834 12/09 クラウドし：柵は木造の守りからの間合い（K02_PALS と同じ）。前の座標のままだと広げた柵の口を塞いだ
      rt.scene.add(fordStakes(W));
      rt.scene.add(palisade(W, [NORTH.x + 7, NORTH.z - 10, NORTH.x + 34, NORTH.z - 10], { h: 2.2, solid: true }));
      // 新加納の砦：四方を柵で囲い、南の大手に冠木門の木戸、北の岐阜への退き口に搦手の口、内に物見の井楼櫓（池田家の家臣の覚書では、渡った後の戦いは新加納の砦）
      // 11/6 専門家の目：前は南と東西の三方の柵だけで、門も櫓も無く「砦」に見えなかった（物差し四の5・十一の2）
      const S = SHINKANO;
      yield 1; rt.scene.add(palisade(W, [S.x - 20, S.z + 10, S.x - 4.5, S.z + 10], { h: 2.4, solid: true }));
      rt.scene.add(palisade(W, [S.x + 4.5, S.z + 10, S.x + 20, S.z + 10], { h: 2.4, solid: true }));
      rt.scene.add(palisade(W, [S.x - 20, S.z + 10, S.x - 20, S.z - 14], { h: 2.4, solid: true }));
      rt.scene.add(palisade(W, [S.x + 20, S.z + 10, S.x + 20, S.z - 14], { h: 2.4, solid: true }));
      rt.scene.add(palisade(W, [S.x - 20, S.z - 14, S.x - 3.5, S.z - 14], { h: 2.4, solid: true }));
      yield 1; rt.scene.add(palisade(W, [S.x + 3.5, S.z - 14, S.x + 20, S.z - 14], { h: 2.4, solid: true }));
      { const km = kabukimon(W, S.x, S.z + 10, 9, 0, { doors: false, roof: false }); km.traverse((o) => { if (o.isMesh) o.userData.camBlock = true; }); rt.scene.add(km); }   // 扉と屋根なしの冠木門（木戸の内で背の後ろのカメラが開いた扉と屋根に埋まった。11/6 夜の通し）
      // 11/19 クラウド（持ち主 k02）⑥：230秒の肩越しで冠木門の柱が画面の左三分の一を黒く塞いだ → 柱を視点の遮りに数え、肩の位置を選び直させる（大坂木津・岩鷲・小田原と同じ）
      yield 1; rt.scene.add(yagura(W, S.x + 14, S.z - 8));
      yield 1; rt.scene.add((yield* villageK(W, YONENO.x - 14, YONENO.z - 16, { n: 6, r: 16, seed: 822 })));
      // 11/11 遊び直し：百々の隊と組む所（村の東の前）から家並みが一軒も写らず、米野「村」で戦う気がしなかった。
      //   村の南の端の家を、百々の旗本の後ろ左（道から外れた田の側）に三軒足す（史跡の案内「対岸の米野村で激突」）
      yield 1; rt.scene.add(village(W, YONENO.x - 20, YONENO.z + 12, { n: 3, r: 10, seed: 1622 }));
      if (V1KW) { yield 1; rt.scene.add((yield* villageK(W, KAWATE.x - 6, KAWATE.z - 42, { n: 6, r: 17, seed: 1600 }))); }   // 川手の町口の家並み（渡しの西の岸）
    } catch (e) { console.warn(e); }
    // 12/12 14:55 UTC クラウド（持ち主 k02）：K834 で戦場を倍にした時、北岸の幟と篝火だけ前の座標（-80・-40／-70・-50）のまま残り、柵の口から東へ四十〜八十歩の
    //   柵の外の野に立っていた。柵の口（NORTH.x）からの間合い（幟 ±20・篝火 ±10）に戻す（数・形は変えない）
    yield 1; for (const [x, z] of [[NORTH.x - 20, NORTH.z - 12], [NORTH.x + 20, NORTH.z - 12], [YONENO.x + 8, YONENO.z + 4], [SHINKANO.x - 10, SHINKANO.z + 6], [SHINKANO.x + 10, SHINKANO.z + 6]]) rt.scene.add(nobori(W, x, z, 'oda', 6));
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    for (const [x, z] of [[NORTH.x - 10, NORTH.z - 8], [NORTH.x + 10, NORTH.z - 8]]) rt.scene.add(kagaribi(W, x, z));
    rt.scene.add(jinmaku(W, HONJIN.x, HONJIN.z, 12, 9, 4, { mon: 'ageha' }));
    yield 1; rt.scene.add(shogi(W, HONJIN.x, HONJIN.z - 2.6, Math.PI));
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    for (const [x, z] of [[HONJIN.x - 8, HONJIN.z + 6], [HONJIN.x + 8, HONJIN.z + 6], [HONJIN.x + 12, HONJIN.z - 6]]) rt.scene.add(nobori(W, x, z, 'ageha', 6));
    // 見せかけの軍勢は置かない（AA・AF・AP9・AQ6）。見える兵は全部本物
    // ---- 東軍（河田の手）。総大将の池田輝政は南岸の本陣の床几に座り、侍の旗本に囲まれて動かない（O・AR3・AV7） ----
    yield 1; F.honjin = yield* allyGroupK(rt, { faction: 'oda', name: '池田照政の本陣', anchor: { x: HONJIN.x, z: HONJIN.z - 2 }, facing: Math.PI, width: 8, aggro: 0, order: 'hold', fixed: true, noRout: true, fullStrength: true },
      dress([{ type: 'busho', n: 1, o: { name: '池田照政', invuln: true, horse: false } }, { type: 'samurai', n: 14 }, { type: 'gun', n: 4 }], IKEDA));
    yield 1; seat(F.honjin.units.find((u) => u.name === '池田照政'));
    // 先手は本人と同じ野から始め、下知で一緒に渡る（BK1）。名のある将は馬上で、侍の旗本を連れる
    yield 1; F.mine = yield* allyGroupK(rt, { faction: 'oda', name: '手勢', anchor: { x: START.x, z: START.z - 10 }, facing: Math.PI, width: 10, aggro: 10, noRout: true, formation: 'yari' },
      dress([{ type: 'samurai', n: 5 }, { type: 'ashigaru', n: 12 }, { type: 'gun', n: 10 }], IKEDA));   // 11/19 K281（司令塔の決め：本人の三十歩内の味方は四十前後・余りを三十〜六十歩の敵へ）：足軽 20→12
    yield 1; F.nagayoshi = yield* allyGroupK(rt, { faction: 'oda', name: '池田長吉の手', anchor: { x: START.x + 14, z: START.z - 6 }, facing: Math.PI, width: 10, aggro: 10, noRout: true, formation: 'yari' },
      dress([{ type: 'busho', n: 1, o: { name: '池田長吉', invuln: true, horse: true } }, { type: 'samurai', n: 6 }, { type: 'ashigaru', n: 8 }, { type: 'gun', n: 7 }], IKEDA));   // K281：足軽 14→8
    yield 1; F.asano = yield* allyGroupK(rt, { faction: 'oda', name: '浅野幸長の先手', anchor: { x: START.x - 14, z: START.z - 6 }, facing: Math.PI, width: 10, aggro: 10, noRout: true, formation: 'yari' },
      dress([{ type: 'busho', n: 1, o: { name: '浅野幸長', invuln: true, horse: true } }, { type: 'samurai', n: 6 }, { type: 'ashigaru', n: 8 }, { type: 'gun', n: 7 }, { type: 'bow', n: 2 }], ASANO));   // K281：足軽 14→8
    // 一柳直盛の手：道案内で先に渡り、家来の大塚権太夫が一番に北岸へ上がった（井伊直政の報告・笠松の史跡の案内）
    yield 1; F.hitotsu = yield* allyGroupK(rt, { faction: 'oda', name: '一柳直盛の手', anchor: { x: START.x - 4, z: START.z - 22 }, facing: Math.PI, width: 8, aggro: 10, noRout: true, formation: 'yari' },
      dress([{ type: 'busho', n: 1, o: { name: '一柳直盛', invuln: true, horse: true, mon: 'kuginuki' } }, { type: 'samurai', n: 1, o: { name: '大塚権太夫', invuln: true } }, { type: 'samurai', n: 4 }, { type: 'ashigaru', n: 6 }, { type: 'gun', n: 5 }], HITOTSU));   // K281：足軽 10→6
    yield 1; F.hitotsu.units.find((u) => u.name === '大塚権太夫').onWound = waitForDuel;
    for (const g of [F.mine, F.nagayoshi, F.asano, F.hitotsu]) { g.defMult = 1.5; g.dmgMult = 1.1; g.aggro = 24; }
    // 始まりから全員が南の筋の堤まで押し出す（始めの二十五秒、皆が背を向けて突っ立っていた。11/6 kaito の目）
    [F.mine, F.nagayoshi, F.asano, F.hitotsu].forEach((g, k) => { g.order = 'hold'; g.anchor = { x: -60 * WD + (k - 1.5) * 6, z: 52 * WD + (k % 2) * 5 }; g.facing = Math.PI; });
    // 東の浅瀬（x=80）を渡る山内一豊の手と、それを撃つ北岸の織田の鉄砲組。川越しに本物の兵どうしが撃ち合い斬り合う
    // 山内一豊の紋は丸に三つ柏（kacchu_data の紋が木瓜のままなので、ここで直に渡す。real_common に書いた）
    yield 1; F.east = yield* allyGroupK(rt, { faction: 'oda', name: '山内一豊の手', anchor: { x: 80 * WD, z: 50 * WD }, facing: Math.PI, width: 10, aggro: 12, noRout: true, order: 'attack', seekRange: 70, fixed: true },
      dress([{ type: 'busho', n: 1, o: { name: '山内一豊', invuln: true, horse: true, mon: 'kashiwa' } }, { type: 'samurai', n: 5 }, { type: 'ashigaru', n: 16 }, { type: 'gun', n: 6 }], YAMAUCHI));
    yield 1; F.east.anchor = { x: 80 * WD, z: 0 };
    yield 1; F.eastFoe = yield* enemyGroupK(rt, { fixed: true, faction: 'oda', name: '東の浅瀬の織田勢', anchor: { x: 80 * WD, z: -42 * WD }, facing: 0, order: 'hold', aggro: 12, width: 10, morale: 92 },
      dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 6 }, { type: 'gun', n: 10 }], WEST));
    yield 1; F.east.dmgMult = 0.35; F.eastFoe.dmgMult = 0.3;
    // ---- 西軍の河田の守り：北岸の柵の前に木造長政の鉄砲組、柵の内に木造と侍の旗本（始めから構えている） ----
    yield 1; F.northGun = yield* enemyGroupK(rt, { fixed: true, faction: 'oda', name: '北岸の鉄砲組', anchor: { x: NORTH.x, z: NORTH.z - 4 }, facing: 0, order: 'hold', aggro: 14, width: 14, morale: 96 },
      dress([{ type: 'samurai', n: 2 }, { type: 'gun', n: 18 }, { type: 'bow', n: 3 }, { type: 'ashigaru', n: 6 }], WEST));
    // 11/19 クラウド k365-cloud-09（K281・司令塔「序盤の段で敵の先手を本人の三十〜六十歩先に」：thickness の90秒で三十〜六十歩の敵が6〜25＝北岸の敵が皆柵の際）：
    //   柵の奥に木造の後備を二線に構える（柵の口から三十余歩・北の筋の中ほどから六十歩）。持ち場を守り、北岸が崩れれば共に退く。
    //   始めは本人から百五十歩離れているので、遠い名無しの間引き（pruneFar）で消えないよう keepReal を付ける
    yield 1; F.northRear = yield* enemyGroupK(rt, { fixed: true, faction: 'oda', name: '木造長政の後備', anchor: { x: GUARD.x, z: GUARD.z - 26 }, facing: 0, order: 'hold', aggro: 9, width: 14, morale: 92 },
      dress([{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 11 }, { type: 'gun', n: 2 }], WEST));
    for (const u of F.northRear.units) u.keepReal = true;
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    F.northGuard = yield* enemyGroupK(rt, { fixed: true, faction: 'oda', name: '北岸の旗本', anchor: { x: GUARD.x, z: GUARD.z }, facing: 0, order: 'hold', aggro: 9, width: 7, morale: 100, noRout: true },
      dress([{ type: 'busho', n: 1, o: { name: '木造長政', hat: 'kabuto_m', horse: true, invuln: true } }, { type: 'samurai', n: 12 }, { type: 'gun', n: 3 }], WEST));
    // 11/8 critic60 二3・二7：渡る間ずっと北岸から撃たれ、浅瀬で味方も本人も倒れる（前は 0.3 で、渡りきるまで命が一度も減らなかった）。
    //   鉄砲組は南の筋を渡る所から届く（aggro 70）。段の弱め（paceFriends）からは外す（_k02fire）
    // invuln だけでは主人公の一撃で討たれる。翌日の岐阜城へ退く将は生存を明示する。
    yield 1; const kozukuri = F.northGuard.units.find((u) => u.name === '木造長政');
    kozukuri.mustLive = true; kozukuri.onWound = waitForGuard;
    F.northGun.dmgMult = 0.7; F.northGun.aggro = 70; F.northGun._k02fire = true; F.northGuard.dmgMult = 0.3;
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    const n = RANKS[rt.G.rank].squad;
    if (n) rt.makeSquad({ x: START.x + 4, z: START.z - 2 }, Math.PI, [{ kind: 'spear', n: Math.min(n, 16) }]);
    yield 1; rt.setPhase('brief');
    // 青い札は二行で切れる（11/10 の 800×450 で「織田勢を破れ」が落ちた）。二十一字に収める
    rt.obj('main', '木曽川を渡り、米野と新加納の織田勢を破れ', 'main');
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    rt.say('池田照政', '福島殿は下の尾越から渡る。我らは河田じゃ。夜の明けぬうちに渡れ', 4.4);
    rt.after(4.6, () => rt.say('一柳直盛', '道はそれがしが案内いたす。まず中洲の小屋場島へ', 3.8));
    // 始まりの待ちは十秒まで（物差し：始まりから全員動く・待ちは十五秒まで）。残りの台詞は渡りながら
    rt.after(9, () => this.begin(rt));
    rt.after(10, () => rt.say(nm(rt), '北の岸に木瓜の旗。堤の上に鉄砲が並んでおりまする', 3.6));
    yield 1; rt.after(14.4, () => rt.say('浅野幸長', '浅瀬は細い。詰まれば撃たれる。止まらず駆け抜けよ', 4));
  },

  // 戦の途中の保存（battle_checkpoint.js・K211 kaito「途中が全部消えるのは最悪」）：②河田の渡し・③米野・④新加納の砦の始まりから続ける。
  //   段の番号は段の流れ（b_depth.js）の番号（間の休みは飛ばす）。飛ばした段の出来事（島の旗・木造と百々の退き・昼と夕）は resumeFx で音もなく
  checkpointStep(rt) { const D = rt.flags.dp; return D && D.on ? D.i : -1; },
  resumeSteps: [2, 4, 6].map((k) => [k, function (rt) {
    const F = rt.flags;
    if (!F.begun) this.begin(rt);
    if (!F.dp?.on) return;
    for (let j = F.dp.i; j < k; j++) this.resumeFx(rt, j);
    depthJump(rt, k);
  }]),
  resumeFx(rt, j) {
    const F = rt.flags;
    const friends = (at) => [F.mine, F.nagayoshi, F.asano, F.hitotsu].forEach((q, k) => { if (q && q.count && !q.routed) { q.order = 'hold'; q.anchor = at(k); } });
    if (j === 0 && !F.isleFlag) {
      F.isleFlag = true;
      for (const [x, z] of [[ISLE.x + 2, ISLE.z], [ISLE.x + 5, ISLE.z - 1.5], [ISLE.x - 2, ISLE.z + 1]]) rt.scene.add(nobori(rt.world, x, z, 'ageha', 6));
      moveHonjin(rt);
    }
    if (j === 2) {
      F.gumasaDown = F.northBroke = true;
      for (const g of [F.northGun, F.northGuard]) for (const u of (g?.units || []).slice()) if (u.alive) rt.army.despawn(u);
      friends((k) => ({ x: YONENO.x + 40, z: YONENO.z + (k - 1.5) * 7 }));
    }
    if (j === 3) rt.world.setTime('day');
    if (j === 4) { F.dodoDown = F.yonenoBroke = true; F.otsukaDone = F.iinumaDown = true; friends((k) => ({ x: -104 * WD + (k - 1.5) * 6, z: -146 * WD + (k % 2) * 5 })); }
    if (j === 5) rt.world.setTime('afternoon');
  },
  resumeAt(rt, step) {
    const P = step === 2 ? ISLE : step === 4 ? { x: YONENO.x + 44, z: YONENO.z } : step === 6 ? { x: -104 * WD, z: -140 * WD } : null;
    return P ? { x: P.x, z: P.z } : null;
  },
  begin(rt) {
    const F = rt.flags;
    if (F.begun) return;
    F.begun = true; F.t0 = rt.t;
    rt.setPhase('siege');
    sfx('horagai', 0.8);
    rt.after(1.2, () => sfx('taiko', 0.8));
    // 11/17 K355 iMac n-kwatch（漫画から：池田が浅瀬を知っていて先に渡り、福島が怒って追う＝功を争う味方同士の怒りが軍を前へ押す）。
    //   下流の尾越から遠い法螺と使番の知らせ一つで、先を越された福島の慌てぶりを伝える（台詞は自分の言葉・札は足さない）
    rt.after(70, () => {
      if (F.ending || rt.over) return;
      sfx('horagai', 0.35);
      rt.say('使番', '尾越の福島勢、河田が先に渡ったと聞き、慌てて川へ乗り入れました！', 3.6);
      rt.after(4.2, () => { if (!F.ending && !rt.over) rt.say('池田照政', '左衛門大夫の怒る顔が見えるようじゃ。岐阜はこちらが先に取る', 3.8); });
    }, true);
    depthStart(rt, { faction: 'oda', flag: 'oda', armor: WEST.armor, friends: () => [F.mine, F.nagayoshi, F.asano, F.hitotsu], look: (list) => dress(list, WEST), scale: 1, backing: false, fixedSpawn: true, dmg: 0.3, botSeek: 40, routeFight: true, botFoeAllowed: k02FoeAllowed, botBackAllowed: kawadaBackAllowed, withdrawWay: kawadaWithdrawWay }, [
      // ① 明け方、南の筋を渡って中洲の小屋場島へ。北岸の鉄砲が浅瀬を撃つ
      island(DP.move({ to: ISLE, obj: '南の筋の浅瀬を渡り、中洲の小屋場島へ行け', label: '小屋場島', r: 9, max: 120, noCheck: !K1225KW_OFF,   // K1497：島へ着くだけでは〔済〕を出さない（印は斬り合いの②③④だけ）
        say: [['一柳直盛', '浅瀬はここじゃ。島まで止まるな']],
        // 北岸の鉄砲組は始めから柵の前に並んでいて（setup）、浅瀬を渡る所を撃つ
        ambush: { d: 40, say: ['浅野の侍', '向こう岸から撃ってきたぞ！　島の松の陰へ駆けよ'], foes: () => [] },
        onEnd: (rt2) => { if (!rt2.flags.isleFlag) { rt2.flags.isleFlag = true; for (const [x, z] of [[ISLE.x + 2, ISLE.z], [ISLE.x + 5, ISLE.z - 1.5], [ISLE.x - 2, ISLE.z + 1]]) rt2.scene.add(nobori(rt2.world, x, z, 'ageha', 6)); rt2.say('池田照政', '島の松に揚羽蝶の旗を立てよ。本陣を小屋場島へ移す', 3.6); moveHonjin(rt2); } } })),
      DP.rest({ dur: 5, heal: 0.9 }),
      // ② 北の筋を渡り、柵の内の木造長政の旗本を追い払う。木造は侍の旗本に囲まれて動かない（BK5）。旗本が崩れると岐阜へ退く（翌日の岐阜城に居た）
      mine(DP.fight({ at: GUARD, title: '河田の渡し', sub: '北の岸に木造長政の鉄砲', obj: '北の筋を渡り、木造長政の旗本を追い払え', max: 200, noRefill: true,
        onEnd: (rt2) => { rt2.flags.gumasaDown = true; },
        say: [['木造長政', '渡らせるな。浅瀬に入った所を撃て！']],
        // 始めから北岸に構えていた組をそのまま段の敵にする（目の前に湧かせない）
        foes: (rt2) => { const C = rt2.flags.dp.cur; for (const g of [F.northGun, F.northGuard]) if (g && g.count) { if (g === F.northGun) g.order = 'hold'; g.dmgMult = g._k02fire ? 0.7 : 0.3; C.groups.push(g); C.nTot = (C.nTot || 0) + g.count; } return []; },
        // 時刻だけで名のある敵の討ち取りを告げず、既にいる旗本と戦う。
        // 柵の前へ新しい槍組を突然出さない。
        later: [{ t: 4, say: ['大塚権太夫', '一柳監物が家来、大塚権太夫。一番に上がるぞ！'], foes: () => [] },
          { t: 22, say: ['大塚権太夫', '柵の口へ続け！　旗本を押し返すぞ！'], foes: () => [] }],
        reward: '河田の渡しを渡った' }), 45, atNorthBattle, 'northBroke'),
      // 12/26 15:10 UTC クラウド（持ち主 k02・⑥ 米野の段の始めに本人が一人で野を駆ける〔16919〕）：描かずの足跡（_k02_gtrace FROM=80）で、北岸が崩れた後の
      //   立て直し（DP.rest）が四隊を『今いる所で hold』にし、北の筋の水の中 (-96,-16〜-43) に五秒据えていた（北岸が崩れた時の堤への寄せ k02 1435行を上書き）
      //   → この立て直しの間も、まだ柵の線の六m より南の隊は柵の前の岸（柵の線の五m 南）まで渡り続ける（数・強さは同じ・?k1226rw=0 で前）
      DP.rest({ dur: 5, heal: 0.9, fn: (rt2) => { rt2.world.setTime('day'); k02RestWade(rt2); } }),
      // 11/17 クラウド K358：act bot で一戦 9〜10 分（4〜7 分の決まり越え）。③の鉄砲組と④の殿を少し減らして詰めた（米野 24→18・殿 16→12）
      // ③ 北岸を下流の米野村へ。昼、百々綱家の隊と組み合う。飯沼長資が大塚権太夫を討って出て、ここで討ち死にする（討ったのは池田長吉とも）
      yoneno(DP.fight({ at: YONENO, title: '米野', sub: '百々綱家の隊が村の前に構える', obj: '米野村へ進み、百々綱家の隊を追い払え', max: 240, noRefill: true,   // 百々が退いた後に「新手の百々綱家の旗本」を湧かせない（11/6）
        say: [['百々綱家', '木造殿は退いたか。米野で食い止める！']],
        foes: () => [keep('米野の鉄砲組', { x: YONENO.x + 14, z: YONENO.z + 6 }, [{ type: 'samurai', n: 2 }, { type: 'gun', n: 9 }, { type: 'ashigaru', n: 7 }], { morale: 96 }),
          keep('百々綱家の旗本', YONENO, [{ type: 'busho', n: 1, o: { name: '百々綱家', hat: 'kabuto_m', horse: true, invuln: true } }, { type: 'samurai', n: 12 }, { type: 'gun', n: 3 }], { width: 7, morale: 100 })],
        later: [{ t: 4, say: ['浅野幸長', '川は越えた。米野を抜けば岐阜じゃ'], foes: () => [] },
          { t: 25, say: ['飯沼長資', '飯沼勘平長資、生年二十一。米野は通さぬ！'], foes: (rt2) => { rt2.flags.iinumaOut = rt2.t; return [keep('飯沼長資の手', iinumaFrom(rt2), [{ type: 'samurai', n: 1, o: { name: '飯沼長資', hat: 'kabuto_m', horse: true, invuln: true } }, { type: 'samurai', n: 5 }, { type: 'ashigaru', n: 8 }], { morale: 100 })]; } }],
        reward: '米野で百々綱家の隊を追い払った' })),
      // 12/19 06:20 UTC クラウド（持ち主 k02・関所の砦の段で味方が来ない）：描かずの足跡で、米野の後の四隊の兵は息切れ（fat 0.9〜1.0）のまま砦へ向かい、
      //   一秒に1.6m でしか歩めず、本人が木戸に着いた時に五十〜百m 後ろだった → 昼過ぎまでの休みで味方の兵も息を半ばまで戻す（数・強さは変えない）。?k1219fb=0 で前
      // 12/19 07:25 UTC クラウド（持ち主 k02・砦の段の初めに四隊が既に三十〜九十m 後ろ）：描かずの足跡で、休みの間は四隊が米野で散った所に止まり（号令 hold）、
      //   砦の段で本人が一秒に五m で駆けると、兵の駆け足（三〜三・五m）では追い付けず木戸に着く時に七十〜百m 後ろだった
      //   → 休みを十秒にし、その間に四隊を砦への道の先（本人から砦へ四十五m）へ駆けて寄せる（本人より先に野へ出る。数・強さは変えない）。?k1219rg=0 で前
      DP.rest({ dur: K1219RG_OFF ? 5 : 10, heal: 0.9, fn: (rt2) => { rt2.world.setTime('afternoon'); k02RestGather(rt2); if (!K1219FB_OFF) for (const g of [F.mine, F.nagayoshi, F.asano, F.hitotsu]) if (g && g.units) for (const u of g.units) if (u.alive && !u.isPlayer) u.fat = Math.min(u.fat || 0, 0.35); } }),   // 新加納の砦は昼過ぎ〜夕方に済んだ
      // ④ 北の新加納の砦。殿がよく防ぐが数で破る。秀信は岐阜城へ退く
      fort(DP.fight({ at: SHINKANO, title: '新加納の砦', sub: '岐阜への道を殿の織田勢が塞ぐ', obj: '新加納の砦の木戸から入り、殿を追い払え', max: 200, noRefill: true,   // 砦の内に「新手の新加納の鉄砲組」を湧かせない（11/6 流しで出た）
        say: [['池田照政', '敵は岐阜城へ退くぞ。新加納の砦を破れ！']],
        foes: () => [keep('新加納の鉄砲組', { x: SHINKANO.x, z: SHINKANO.z + 4 }, [{ type: 'samurai', n: 2 }, { type: 'gun', n: 10 }, { type: 'ashigaru', n: 6 }], { morale: 94 }),
          keep('新加納の殿', { x: SHINKANO.x, z: SHINKANO.z - 6 }, [{ type: 'samurai', n: 5 }, { type: 'ashigaru', n: 7 }], { morale: 96 })],
        reward: '新加納の砦を破り、岐阜へ追い込んだ' })),
    ], (rt2) => this.win(rt2));
  },

  win(rt) {
    const F = rt.flags;
    if (F.ending) return;
    // 逆寄せを終えるまでは戦闘中の段を保ち、勝利の演出を先に始めない。
    rt.tracker.main = true;
    if (jikanHold(rt, { scriptedEnd: true }, 30)) { F.k02AwaitWave = true; return; }
    F.ending = true;
    rt.setPhase('end');
    rt.objDone('main');
    rt.award((t) => { t.main = true; t.special = { label: '木曽川を渡り、米野で勝った', pts: 40 }; }, '木曽川を渡り、米野で勝った');
    sfx('horagai', 0.9);
    rt.banner('米野の戦い　勝ち', '織田秀信は岐阜城へ退いた');
    rt.player.u.invuln = true;
    // 12/05 19:20 UTC クラウド k02 持ち主（歴史好き bot 385秒「敵が近いのに、まわりの兵の多くが棒立ち」★★13回）：勝ちの後の余韻の三十秒、
    //   残った敵の組が味方の新手・池田の二陣の三十m 内に立ったままで、両方が向き合って止まっていた。勝ちが決まったら残る敵は岐阜へ崩れて退く（秀信は岐阜城へ退いた）
    //   19:20 退く敵に noEngage を付けると味方が的にできず、追わずに立って見送った → 付けない（味方は崩れた敵を追い討つ）
    for (const g of rt.army.groups) if (g.team === 1 && g.count && !g.routed) { g.noRout = false; g.focus = null; g.order = 'flee'; g.routed = true; g.morale = 0; rt.army.routStep?.(g, 0); }
    F.k02t0?.ending?.();   // 使番「秀信、岐阜城へ籠もりました！」（k02_kawada/tosen.js）
    rt.after(4.4, () => rt.say('池田照政', '木曽川は越えた。中納言は城に籠もる。次は岐阜じゃ', 4));
    rt.after(8.8, () => rt.say('浅野幸長', '尾越の福島殿より先に渡った。信長公の孫の城か、相手に不足はない', 4.4));
    rt.after(13.2, () => rt.say(nm(rt), '明日は岐阜の城攻めでござるな。金華山が見えまする', 4));
    // 締めの台詞を最後まで見せ、戦後の余韻を三十秒残してから結果へ進む。
    rt.finish({ scriptedEnd: true }, 30);
  },

  lose(rt) {
    const F = rt.flags;
    if (F.ending || !rt.canFailMission()) return;
    F.ending = true;
    rt.setPhase('end');
    rt.objFail('main');
    rt.tracker.main = false;
    rt.banner('渡れなかった', '川の守りは崩せなかった');
    rt.say('池田照政', '日が暮れる。今日は退く', 4);
    rt.finish({ failureReason: '日暮れまでに米野と新加納を破れなかった' }, 6);
  },

  update(rt, dt) {
    const F = rt.flags;
    // 11/21 19:10 UTC クラウド kaito2（持ち主 k02・K582 の関所）：act bot 260秒 砦の段で崩れた敵の侍が北の岐阜へ退き、追手が二十五歩内にいるため
    //   leaveField で外されず、戦場の端（moveLim 250）を越えて (-95,-259) まで走った（9回）。端の三歩内へ来た逃げる兵は落ち延びたとして外し、
    //   逃げていない兵は端の一歩内へ留める（毎コマ・兵の数だけの軽い比べ）
    //   11/21 22:00 UTC クラウド（持ち主 k02）：退く下知の出た組（岐阜方の旗本の後ろ 二・hold／retreat）の兵は逃げ札が立たず、北の端を越えて (-81,-259) へ出て
    //   端へ戻すと一息で十三歩飛んでいた（act bot 2本）→ 崩れた組・退く組の兵も、端へ来たら落ち延びとして外す。勝った後の余韻（F.ending の三十秒）の間も止めずに回す（止まっていて端の外へ出ていた）
    { const L = (rt.world?.def?.moveLim || 250 * WD) - 3;
      // K738：毎コマ全兵を巡るので for…of をやめて番号で読む（配列の for…of と同じく毎回今の長さで読むので、同じ順・同じ答え）
      const AU = rt.army.units;
      for (let k = 0; k < AU.length; k++) {
        const u = AU[k];
        if (!u.alive || u.gone || u.isPlayer || !u.pos || (Math.abs(u.pos.x) < L && Math.abs(u.pos.z) < L)) continue;
        // 12/25 クラウド（持ち主 k02・一番の禁止）：落ち延びの兵も映っている間は外さず端に留め、画面の外へ出てから外す（?k1225vk=0 で前）
        if ((u.fleeing || u.group?.routed || u.group?.order === 'retreat') && (K1225VK_OFF || u.offscreen === true)) { rt.army.despawn(u); continue; }
        const M = L + 2; u.pos.x = Math.max(-M, Math.min(M, u.pos.x)); u.pos.z = Math.max(-M, Math.min(M, u.pos.z));
      } }
    if (F.ending) return;
    // 11/30 stall_kick 係 iMac（K659）：mem_budget 300 --mobile 描かずで携帯の本物の兵の山 270（上限 250 越え）。長島・森部と同じ共通の手で、見えない所で待つ名の無い兵だけ外す
    // 11/30 stall_kick 係 iMac（K659）：上の直しの後も peak.mjs で 45〜50秒に 252〜257（一秒ごとの見の間に段の兵が立つ分）。八人の余りを残して見る
    tedoMemCap(rt, dt, realCapOf(rt.def) - 8);
    // 11/28 クラウド（持ち主 k02・K564 重さ）：一コマが温めた後 39.2ms（35ms 越え・k582_gate_all.md）。道の始めの行軍の列（飾りの味方十八人・march_open.js）が
    //   着いた後 (-69,77) に立ち続け、本人の六十〜百三十m 後ろで画面の外のまま戦の終わりまで残っていた（描かずの足跡 35〜111秒）。
    //   鳶ヶ巣・天王寺と同じ手：30秒より後、列の誰もが本人の六十m の外で画面の外なら列ごと外す（前線の兵と斬り合いは触らない）
    { const mg = F.marchG, MP = rt.player?.u;
      if (mg && !F._mgOff && rt.t > 30 && MP?.alive && (F._mgT = (F._mgT || 0) - dt) <= 0) {
        F._mgT = 1;
        const us = (mg.units || []).filter((u) => u.alive && !u.gone);
        if (!us.length) F._mgOff = true;
        else if (!us.some((u) => !u.offscreen || Math.hypot(u.pos.x - MP.pos.x, u.pos.z - MP.pos.z) < 60)) { for (const u of us) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } } F._mgOff = true; }
      } }
    depthTick(rt, dt);
    quietCalls(rt);
    F.k02t0?.tick?.(dt);
    huntPlayer(rt, F, dt);
    woundSoften(rt, F, dt);
    northLeftover(rt, F, dt);
    // 11/18 23:15 UTC クラウド kaito2（act bot の足跡：段③で崩れた新手の三組が逃げ向き東＝池田勢の方へ、(-44,-60)・(-4,-41) まで走り込む）。
    //   織田方の退き口は北の岐阜。東へ向いた逃げ向きは北西へ直す（一秒に一度）
    if ((F._fleeT = (F._fleeT || 0) - dt) <= 0) {
      F._fleeT = 1;
      for (const q of rt.army.groups) if (q.team === 1 && q.count && !q._k02road && q.fleeDir && q.fleeDir.x > 0.3) {   // 米野から砦への道筋へ退く組（_k02road）は除く
        q.fleeDir = { x: -0.45, z: -0.89 }; q.fleeSet = true; }
    }
    // 11/19 02:05 UTC クラウド kaito2（描かずの足跡）：段①の十八秒ごろから、北岸の鉄砲組と木造の旗本が柵を出て北の筋を渡り、小屋場島の北の縁（z 0）まで
    //   打って出ていた（段②の初めに本人の十五歩内の敵十〜十八・本人の六歩内の味方四十〜六十＝島で揉み合い、柵の口では斬り合いが無かった）。
    //   木造の手は北岸の柵で守った（BK5）。北岸が崩れるまで、二組を柵の前と柵の内の持ち場へ留める（鉄砲の射程はそのまま・数と強さは変えない）
    if (!F.northBroke && F.dp?.on && F.dp.i < 2) {
      for (const [q, at, ag] of [[F.northGun, { x: NORTH.x, z: NORTH.z - 4 }, 70], [F.northGuard, GUARD, 9]]) {
        if (!q || !q.count || q.routed || q.order === 'retreat') continue;
        if (q.order !== 'hold' || q.focus) { q.order = 'hold'; q.focus = null; q.anchor = { x: at.x, z: at.z }; q.facing = 0; q.aggro = ag; }
      }
    }
    // 11/19 クラウド k365-cloud-09（K281・司令塔の決め：本人から三十〜六十歩に敵の本物四十。描かずの数えで、②北岸・③米野の新手五組（百二十余り）が
    //   皆本人へ掛かって三十歩内に詰まり、奥が空）：本人に近い新手二組は掛かり続け、残りの新手は二線（北岸＝柵の奥・米野＝村の西）に構えて待つ。
    //   前の二組が崩れれば次に近い組が掛かる（敵の数・強さは変えない）
    if (F.dp?.on && (F.dp.i === 2 && !F.northBroke || F.dp.i === 4 && !F.yonenoBroke) && (F._k02lineT = (F._k02lineT || 0) - dt) <= 0) {
      F._k02lineT = 1;
      const P = rt.player.u.pos, cen = (q) => { let x = 0, z = 0, n = 0; for (const u of q.units) if (u.alive) { x += u.pos.x; z += u.pos.z; n++; } return n ? { x: x / n, z: z / n } : null; };
      const gs = rt.army.groups.filter((q) => q.team === 1 && q.name === '新手' && q.count && !q.routed && q.order !== 'retreat' && !q._k02line0).map((q) => ({ q, c: cen(q) })).filter((o) => o.c)
        .sort((a, b) => Math.hypot(a.c.x - P.x, a.c.z - P.z) - Math.hypot(b.c.x - P.x, b.c.z - P.z));
      gs.forEach(({ q }, k) => {
        if (k < 2) { if (q._k02line) { q._k02line = false; q.order = 'attack'; q.aggro = 14; } return; }
        const m = k - 2, at = F.dp.i === 2 ? { x: GUARD.x + (m % 3 - 1) * 14, z: GUARD.z - 16 - Math.floor(m / 3) * 10 } : { x: YONENO.x - 24 - Math.floor(m / 3) * 10, z: YONENO.z - 14 + (m % 3) * 14 };
        q._k02line = true; q.order = 'hold'; q.focus = null; q.anchor = at; q.facing = F.dp.i === 2 ? 0 : Math.PI / 2; q.aggro = 9;
      });
    }
    huntFace(rt, F, dt);
    huntTurn(rt, F, dt);
    huntGun(rt, F);
    northGunSoft(rt, F);
    // 11/28 07:00 UTC クラウド k02 持ち主：続きの段（K652・tokugawa_more.js）は同じ F.dp を段0から数え直すので、元の段の仕組み（i===2・4・6 の留め・大塚・弾除け）を動かさない
    const C = F.dp && F.dp.on && F.k652m !== 'on' ? F.dp.cur : null;
    if (C && F.dp.i === 2) {
      // 木造の旗本は柵の内で南を向いて構える（前へ出て行かない・背を向けて歩かない。BK5）
      const g = holdGuard(C, '北岸の旗本', GUARD, 0);
      // 12/24 10:55 UTC クラウド（持ち主 k02・act bot --mobile 描かず 1040-2〔失〕1080秒）：旗本が七人まで減った170秒の後、旗本のひとりが本人の二十五m 内のまま
      //   柵の口から東へ五百m（x +400・地図の縁）まで駆け、本人がそれを追って柵の口の六十m 外に出たので『着いて戦った』が立たず、段2 が六百五十秒（討7 のまま）。
      //   米野の百々（12/19 k1219dl）と同じく、北岸が崩れるまで旗本は柵の口の三十五m より外へ出ず、外へ出たら柵の口へ戻る（数・強さは同じ・?k1224gt=0 で前）
      if (g && !K1224GT_OFF && !F.northBroke) for (let k = 0; k < g.units.length; k++) {
        const u = g.units[k];
        if (!u.alive || Math.hypot(u.pos.x - GUARD.x, u.pos.z - GUARD.z) <= 35) continue;
        u.target = null; u.atk = null; u.aiT = 1.5; u.moveTo = { x: GUARD.x + (k % 5 - 2) * 2, z: GUARD.z - 4 };
      }
      // 11/18 クラウド（持ち主 k02）：共通の寄せ（battle_pressure・段の四十五秒後）で北岸の鉄砲組が柵の前を離れ、鉄砲ごと南の筋の河原まで
      //   打って出ていた（act bot：86〜120秒に x −51,z −12 で鉄砲組十人と斬り合い）。鉄砲は柵の前に並んで撃ち、寄った者とだけ斬り合う。射程（aggro 70）はそのまま
      const ng = F.northGun;
      if (ng && ng.count && !ng.routed && !F.northBroke && ng.order === 'attack') { ng.order = 'hold'; ng.focus = null; ng.anchor = { x: NORTH.x, z: NORTH.z - 4 }; ng.facing = 0; }
      // 段の到着判定だけでなく退却も本人を待つ。南岸で止まっている間に木造が退くと、目標の将に会えない。
      // 11/18 18:40 UTC クラウド（持ち主 k02）：k365-cloud-09 が入れた『百八十秒・三百秒で本人が来なくても崩す』は kaito 11/6（段は本人が着いて戦った時だけ済む・lessons 77行）に背くので戻した。
      //   中学生 bot の止まりは着ける側（ピンを浅瀬の筋の北の岸へ立てる gateWay）で直す
      // 11/18 21:10 UTC クラウド kaito2（act bot の足跡：本人が柵の口の内にいて旗本の二十五歩内は2〜7人なのに、柵から離れた旗本まで数えて六を切らず段②が百七十秒）：
      //   柵の口の三十歩内に残る旗本だけを数える
      // 11/18 22:55 UTC クラウド kaito2（act bot の足跡：旗本が四人まで減っても、本人は北の筋を渡り切った岸（柵の口の二十〜三十歩手前・z −20〜−28）で
      //   新手と斬り合っていて柵の際（z −32 より北）に数えられず、段②が百七十〜二百二十秒・その間の討ち取り0〜4）。北の筋を渡り切り柵の口の三十二歩内なら「着いて戦った」に数える
      const PP = rt.player.u.pos, atG0 = atNorthBattle(PP);
      // 12/24 05:00 UTC クラウド（持ち主 k02・act bot --mobile 0450 の足跡）：旗本が柵の口の三十歩内に六人まで減った165秒、本人は離れた旗本ひとりを追って
      //   柵の口の三十二m 外 (-127,-80) へ出ていて数えられず、そのまま西へ二百m 追い、段2 が三百八十秒に延びた
      //   → 柵の口で戦った後二十秒の間は、柵の口の六十m 内なら『着いて戦った』に数える（数・強さは同じ・?k1224ag=0 で前）
      if (atG0) F._k02atGT = rt.t;
      const atG = atG0 || (!/[?&]k1224ag=0\b/.test(globalThis.location?.search || '') && F._k02atGT != null && rt.t - F._k02atGT < 20 && Math.hypot(PP.x - GUARD.x, PP.z - GUARD.z) < 60);
      // 段が始まる前に旗本が全滅すると foes は空の組を登録しない。
      // 本人が北岸に着いた後は、残兵ゼロとして退却へ進める。
      // 12/24 05:05 UTC クラウド（持ち主 k02・段2 の本人の討ち 0〜3）：act bot --mobile 描かず 0455-2 の足跡で、本人が柵の口へ着いた時は旗本が味方の刃で
      //   三十歩内六人まで減っていて、着いて数秒で段が済み討1。→ 柵の口に着いてからこの段で本人が四人討つか、着いて四十秒たつまでは旗本を崩さない
      //   （その間は味方の刃も米野と同じ0.5・paceFriends）。数・強さ・旗本の補いは同じ。?k1224gk=0 で前（後備の起こしの留め k1224wh と組で）
      if (atG && F.k02KitaArr == null) { F.k02KitaArr = rt.t; F.k02KitaK0 = rt.stats.kills; }
      // 12/25 13:40 UTC クラウド（持ち主 k02・段2 が本人の討ち0で済む）：act bot --mobile 描かず 1312 の足跡で、本人は柵の口の二十五m 手前 (-97,-46) で
      //   息切れの後に立ったまま（速0・討0）、鉄砲組二十が柵の前に構えたまま、着いて四十秒の刻だけで木造が退き段2 が済んだ（kaito 12/06「本人がやらないと進まない」）
      //   → 四十秒は本人が段の敵の十四m 内で斬り合っている間（または柵の口の三十m 内に段の敵が二人より少ない間）だけ数える（数・強さは同じ・?k1225ke=0 で前）
      if (F.k02KitaArr != null && !K1225KE_OFF) {
        const live = C.groups.reduce((n, q) => n + (q && !q.routed ? q.units.filter((u) => u.alive && !u.fleeing && Math.hypot(u.pos.x - GUARD.x, u.pos.z - GUARD.z) < 30).length : 0), 0);
        const eng = live < 2 || C.groups.some((q) => q && !q.routed && q.units.some((u) => u.alive && !u.fleeing && Math.hypot(u.pos.x - PP.x, u.pos.z - PP.z) < 14));
        if (eng) F.k02KitaEng = (F.k02KitaEng || 0) + dt;
      }
      const kitaT = K1225KE_OFF ? (F.k02KitaArr != null ? rt.t - F.k02KitaArr : 0) : (F.k02KitaEng || 0);
      // 12/25 JPjoy（kaito 12/06「本人がやらないと進まない」）：柵の口に着いて立つだけで、討0のまま121秒・262秒で段2 が済んだ（描かず bot で段2まで・着いた後は何もしない）。
      //   → 四十秒の刻は、着いてから本人が敵に一撃を当てた（下の onPlayerHit）か討った時だけ効く。詰まりの逃げ道：柵の口の三十m 内の段の敵が二人より少なく、
      //   本人の十四m 内に敵がいない時は、四十秒を数え終えた後に刃を振る・撃つだけでよい（数・強さは同じ・?k1225hk=0 で前）
      if (F.k02KitaArr != null && !K1225HK_OFF && !F.k02KitaAct) {
        const pl = rt.player, me = pl.u;
        if (pl.shot || pl.draw > 0) F.k02KitaShot = true;   // 討ちの数は弓・鉄砲を使った人だけ（前に斬った手負いが後で倒れた分では手が立たない。槍・刀は onPlayerHit）
        if (F.k02KitaShot && rt.stats.kills > F.k02KitaK0) F.k02KitaAct = true;
        else if (kitaT >= 40 && (me.swing || me.atk || pl.shot || pl.draw > 0)   // 着いてすぐの空振りは数えない
          && C.groups.reduce((n, q) => n + (q && !q.routed ? q.units.filter((u) => u.alive && !u.fleeing && Math.hypot(u.pos.x - GUARD.x, u.pos.z - GUARD.z) < 30).length : 0), 0) < 2
          && !rt.army.units.some((u) => u.alive && !u.gone && !u.fleeing && u.team !== me.team && !u.isStruct && !u.civ && Math.hypot(u.pos.x - PP.x, u.pos.z - PP.z) < 14)) F.k02KitaAct = true;
      }
      const kitaWait = !K1224GK_OFF && F.k02KitaArr != null && (rt.stats.kills - F.k02KitaK0 < 4 && kitaT < 40 || !K1225HK_OFF && !F.k02KitaAct);
      F.k02KitaWait = kitaWait;
      if (!F.gumasaDown && atG && !kitaWait && (!g || (!g._dpFill && guardStrength(g, (q) => Math.hypot(q.x - GUARD.x, q.z - GUARD.z) < 30) <= 6))) F.gumasaDown = true;
      if (g && !F.gumasaDown) g.noRout = true;
      // 木造の旗本が五人を切ったら、木造は岐阜へ退き、北岸の守りは崩れて段が済む（木造は討たせない）
      if (F.gumasaDown && !F.northBroke) {
        F.northBroke = true; C.later.length = 0;
        const kozukuri = g && g.units.find((u) => u.name === '木造長政');
        if (kozukuri) kozukuri.onWound = null;
        for (const q of [...C.groups, F.northRear]) if (q && q.count && !q.routed) { q.fleeDir = { x: 0, z: -1 }; q.fleeSet = true; q.noRout = false; q.order = 'retreat'; q.morale = 0; }
        // 11/18 クラウド（持ち主 k02）：北岸で出た待つ備の新手は段の組に入らず、木造が退いた後も堤の上で本人に掛かり続けた
        //   （act bot：段③の初めの百七十秒を x −55〜−97 の新手と斬り合い、米野村の印に37mまでしか寄れず・戦529〜579秒）。木造と一緒に北へ退かせる
        for (const q of rt.army.groups) if (q.team === 1 && (q.isReserve || q._rsv) && q.count && !q.routed && q.name === '新手') { q.stay = false; q.fleeDir = { x: 0, z: -1 }; q.fleeSet = true; q.noRout = false; q.order = 'retreat'; q.morale = 0; }
        rt.say('木造長政', '柵は破れた。岐阜の城へ退け！', 3);
        rt.after(3.2, () => rt.say('浅野の侍', '木造が退くぞ！　北の岸は取った', 3.5));
        // 北岸を取ったら、味方の備はそのまま隊で米野の手前の堤へ押し出す（本人だけが先に一人で米野へ走らない）
        [F.mine, F.nagayoshi, F.asano, F.hitotsu].forEach((q, k) => { if (q && q.count) { q.order = 'hold'; q.anchor = { x: YONENO.x + 40, z: YONENO.z + (k - 1.5) * 7 }; q.facing = -Math.PI / 2; } });
      }
    }
    if (C && F.dp.i === 4) {
      // 百々の旗本は村の前で東を向いて構え、百々が討たれるまで崩れない
      const g = holdGuard(C, '百々綱家の旗本', YONENO, Math.PI / 2);
      const dodo = g && g.units.find((u) => u.name === '百々綱家');
      if (dodo) dodo.mustLive = true;
      // 12/19 15:20 UTC クラウド（持ち主 k02・米野の段の長さ／0958 の東の外 (401,-84) と同じ型）：act bot --mobile 1508 の足跡で、旗本が一〜二人に減った後、
      //   討たれない百々（馬・mustLive）が本人の六歩先のまま村から東へ二百五十m（x +44）まで駆け、本人がそれを追って村の四十歩の外に出たので
      //   百々の退き（本人が村の四十歩内）が立たず、米野の段が三百六秒。米野が崩れるまで百々は村の二十八歩より外へ出ず、外へ出たら村へ戻る（?k1219dl=0 で前）
      if (dodo && dodo.alive && !K1219DL_OFF && !F.yonenoBroke && Math.hypot(dodo.pos.x - YONENO.x, dodo.pos.z - YONENO.z) > 28) {
        dodo.target = null; dodo.atk = null; dodo.aiT = 1.5; dodo.moveTo = { x: YONENO.x + 6, z: YONENO.z };
      }
      // 米野の鉄砲組は村の前で東を向いて撃つ（一人で来た本人へ村から打って出ない）
      holdGuard(C, '米野の鉄砲組', { x: YONENO.x + 14, z: YONENO.z + 6 }, Math.PI / 2);
      // 12/12 18時 クラウド（持ち主 k02・天王寺の関所 ✕ 点51・米野の段の斬り合い 4＝天王寺 12）：味方の四隊は村の東四十歩の堤に止まり、
      //   百m 内に敵百四十八がいても睨み合うだけだった。本人が村の七十歩の内へ来たら、味方も村の前（二十四歩）へ押し出して百々・鉄砲組・新手と組み合う
      //   （本人より先に味方だけで村へ掛からない。百々が退く条件は本人の四十歩と大塚の一騎打ちのまま）。?k1212yf=0 で前
      // 12/12 20:50 UTC クラウド（持ち主 k02・関所の取り直し 点63・米野の段 斬1）：関所の bot は村の七十歩の手前で村から出た新手と斬り合い、押し出しが掛からなかった
      //   → 本人が村の百歩の内で敵と斬り合い始めた時も押し出す（味方は本人の後ろ四十歩の堤から出るので、本人より先に村へは着かない）。?k1212yf2=0 で七十歩だけ
      // 12/19 15:05 UTC クラウド（持ち主 k02・09:12 の［未］米野の段の長さ）：act bot --mobile 描かず 2本の足跡（POSLOG）で、段③の初めの三十〜五十秒、
      //   本人が北岸の柵の口 (-92,-70) に留まり、表の塊の起こしで起きた岐阜方の後詰・旗本の後ろ（北岸の崩れで退かない組）の残りと斬り合っていた
      //   （任務の印は米野村・百々との間合い百四十〜百八十m）。北岸の崩れの後も柵の口の七十歩内に残る岐阜方の組は、米野の村の前（村+30）へ退いて
      //   百々の手と並んで構える（数・強さは変えない・村の前で本人と味方の押し出しに当たる）。?k1219ng=0 で前
      if (!K1219NG_OFF && !F._k02yfPush && (F._k02ngT = (F._k02ngT || 0) - dt) <= 0) {
        F._k02ngT = 1;
        let k = 0;
        for (const q of rt.army.groups) {
          if (q.team !== 1 || !q.count || q.routed || q.order === 'retreat' || q.name === '新手' || C.groups.includes(q) || q._k02ng) continue;
          let sx = 0, sz = 0, n = 0;
          for (const u of q.units) if (u.alive) { sx += u.pos.x; sz += u.pos.z; n++; }
          if (!n || Math.hypot(sx / n - GATE.x, sz / n - GATE.z) > 70 || Math.hypot(sx / n - YONENO.x, sz / n - YONENO.z) < 60) continue;
          q._k02ng = true; q.stay = false; q.focus = null; q.order = 'hold';
          q.anchor = { x: YONENO.x + 30, z: YONENO.z - 10 + (k++ % 3) * 10 }; q.facing = Math.PI / 2; q.aggro = 12;
        }
      }
      const yfD = Math.hypot(rt.player.u.pos.x - YONENO.x, rt.player.u.pos.z - YONENO.z);
      if (!K1212YF_OFF && !F.yonenoBroke && !F._k02yfPush && (yfD < 70 || (!K1212YF2_OFF && yfD < 100 && k02NearFoe(rt, 8)))) {
        F._k02yfPush = true;
        [F.mine, F.nagayoshi, F.asano, F.hitotsu].forEach((q, k) => { if (q && q.count && !q.routed) { q.order = 'hold'; q.focus = null; q.anchor = { x: YONENO.x + 24, z: YONENO.z + (k - 1.5) * 8 }; q.facing = -Math.PI / 2; q.aggro = 12; } });
        rt.say('浅野の侍', '村の前へ押し出せ！　百々の手と組み合え！', 3);
      }
      // 11/18 07:55 UTC クラウド（持ち主 k02）：描かずの数え（既定の bot）で、村から出た新手二十八人が本人を村の東六十歩（x−80・柵の口の近く）まで追い、
      //   百五十秒そこで斬り合った。百々は本人が村の四十歩の内に来るまで退かないので段③が三百七秒。村から四十五歩より外へ出た新手は村の前へ引き戻す
      if (!F.yonenoBroke && (rt._k02leash = (rt._k02leash || 0) - dt) <= 0) {
        rt._k02leash = 1;
        let k = 0;
        for (const q of rt.army.groups) {
          if (q.team !== 1 || q.name !== '新手' || !q.count || q.routed || q.order === 'retreat') continue;
          let sx = 0, sz = 0, n = 0;
          for (const u of q.units) if (u.alive) { sx += u.pos.x; sz += u.pos.z; n++; }
          // 12/12 23:55 UTC クラウド（持ち主 k02・関所の米野の段 斬1〜7）：押し出しの後は、村の四十五歩内に留まる新手も村の前の四隊の側（村+24 の手前 村+14）へ出て組む。?k1212ys=0 で前
          if (n && !K1212YS_OFF && F._k02yfPush && Math.hypot(sx / n - YONENO.x, sz / n - YONENO.z) <= 45) {
            q.order = 'hold'; q.focus = null; q.anchor = { x: YONENO.x + 14, z: YONENO.z - 8 + (k++ % 3) * 8 }; q.facing = Math.PI / 2; q.aggro = 30;
            continue;
          }
          if (n && Math.hypot(sx / n - YONENO.x, sz / n - YONENO.z) > 45) {
            q.order = 'hold'; q.focus = null; q.anchor = { x: YONENO.x + 18, z: YONENO.z - 8 + (k++ % 3) * 8 }; q.facing = Math.PI / 2; q.aggro = 12;
          }
        }
      }
      // 飯沼長資が出て大塚権太夫との一騎打ちが済むまで、百々の旗本は退かない（先に米野が崩れて一騎打ちが無くなっていた。11/6 流し）
      const ot = F.hitotsu && F.hitotsu.units.find((q) => q.name === '大塚権太夫');
      // 米野へ寄る前に味方だけで百々を退かせず、本人が将の見える所まで来てから退く。
      // 時間だけで一騎打ちや飯沼の討死を済ませない。本人が来て戦い、実際の決着を待つ。
      if (!F.dodoDown) {
        if (g) g.noRout = true;
        // 旗本が既に全滅して組ごと外れた場合も残兵ゼロとして扱う。
        // 組の生成中は待ち、本人の到着と一騎打ちの条件は残す。
        if ((!g || (!g._dpFill && guardStrength(g, (q) => Math.hypot(q.x - YONENO.x, q.z - YONENO.z) < 45) <= 9)) &&
          Math.hypot(rt.player.u.pos.x - YONENO.x, rt.player.u.pos.z - YONENO.z) < 40 &&
          (F.otsukaDone || !(ot && ot.alive))) F.dodoDown = true;
      }
      // 飯沼長資の手は退かず、飯沼が倒れるまで斬り合う（米野で討ち死に）
      const ig = C.groups.find((q) => q.name === '飯沼長資の手');
      if (ig && !ig.routed) ig.noRout = !F.iinumaDown;
      if (F.dodoDown && !F.yonenoBroke) {
        F.yonenoBroke = true;
        if (dodo) dodo.onWound = null;
        // 段の中心から出た旗本は、共通の生成で退く向きがゼロになる。岐阜へ向かう北を明示する。
        // 11/19 01:50 UTC クラウド（持ち主 k02）：190秒の肩越しで、米野から砦への野に本人一人＝空の野（前の持ち主の二つの試しは戻した）。
        //   百々の兵は岐阜へ退いた＝岐阜への道は新加納を通る。真北でなく砦への道筋（北北東）へ退かせ、本人が砦へ向かう野に退く織田勢を見せる
        for (const q of C.groups) if (q.count && q.name !== '飯沼長資の手') { q._k02road = true; q.fleeDir = { x: 0.45, z: -0.89 }; q.fleeSet = true; q.noRout = false; q.order = 'retreat'; q.morale = Math.min(q.morale, 20); }
        rt.say('百々綱家', '米野は持たぬ。岐阜へ退け！', 3);
        rt.after(3.2, () => rt.say('池田の侍', '百々の旗が退くぞ！　米野は崩れた', 3.5));
      }
      // 飯沼との戦いまで済ませてから次へ進む。百々だけ退いた時に出発すると、
      // まだ戦う飯沼を本人だけに任せ、毎秒の持ち場合わせとも命令が食い違う。
      if (F.yonenoBroke && F.otsukaDone && F.iinumaDown && !F.k02March) {
        F.k02March = true;
        [F.mine, F.nagayoshi, F.asano, F.hitotsu].forEach((q, k) => {
          if (!q || !q.count || q.routed) return;
          if (q._k02sp == null) q._k02sp = q.speed || 2.2;
          q.order = 'hold'; q.anchor = { x: -104 * WD + (k - 1.5) * 6, z: -146 * WD + (k % 2) * 5 }; q.facing = Math.PI; q.speed = Math.max(q._k02sp, 4.6);
        });
      }
    }
    if (C && F.dp.i === 6) {
      // 砦の守り手は柵と門の内から撃ち、木戸の内で槍を構える（柵の外に一列に並ばない。十一3）
      holdGuard(C, '新加納の鉄砲組', { x: SHINKANO.x, z: SHINKANO.z + 3 }, 0);
      if (!F.k02InCry) holdGuard(C, '新加納の殿', { x: SHINKANO.x, z: SHINKANO.z - 5 }, 0);
      // 11/18 09:00 UTC クラウド（持ち主 k02）：act bot「新加納の砦の木戸に着いて何も起きない（435秒）」＝本人が木戸の前で味方を待つ間、砦は黙っていた。
      //   本人が木戸の三十歩内に来たら、砦の鉄砲組が本人を撃ち（命六割で放す）、殿が一度だけ声を掛ける。数・強さは変えない
      const P = rt.player?.u, gg = C.groups.find((q) => q.name === '新加納の鉄砲組');
      const near = P?.alive && Math.hypot(P.pos.x - FORT_GATE.x, P.pos.z - FORT_GATE.z) < 30;
      if (gg && !gg.routed && gg.count) {
        if (near && P.hp >= P.maxHp * 0.6 && !gg.focus) gg.focus = P;
        else if ((!near || P.hp < P.maxHp * 0.6) && gg.focus === P) { gg.focus = null; for (const v of gg.units) if (v.target === P) { v.target = null; v.aiT = 0; } }
        // 11/21 03:55 UTC クラウド kaito2（持ち主 k02）：act bot 3本に1本、木戸の前で鉄砲組十人の弾が八秒に四発（一発35・命100→65→28→7）当たり倒れた
        //   （命六割で的を放しても、木戸の前で一番近い敵は本人だけなので撃ち続ける）。命が六割を切った間だけ、本人に当たる弾を四割に（数・味方への弾は変えない）
        //   11/22 クラウド（持ち主 k02）：命六割台で弾35・22を受けて倒れた（act bot）→ 和らげを向けた組・刃の和らげと同じ七割未満からに揃える
        //   11/22 クラウド（持ち主 k02）：命二十台で弾10を三つ受けて倒れた（act bot 295秒）→ 命四割未満は一割五分に
        // 12/12 07:30 UTC クラウド k02 持ち主（act bot --mobile 337秒で倒れた：砦の段で囲まれた命100の本人へ、二〜三m の鉄砲組の弾35が続けて入り計141）
        //   → 米野の鉄砲組（huntGun）と同じく、囲まれて斬り合う間は本人に当たる弾を五割に（数・持ち場・味方への弾は変えない・?k1212fg=0 で前）
        gg._k02pScale = !P?.alive ? 1 : P.hp < P.maxHp * 0.4 ? 0.15 : P.hp < P.maxHp * 0.7 ? 0.4 : (P.mobbed && !K1212FG_OLD) ? 0.5 : 1;
        gg.dmgMultPlayer = (gg.dmgMult ?? 1) * gg._k02pScale;
        gg.gunCapPlayer = gg._k02pScale < 1 ? gg._k02pScale : undefined;
      }
      // 11/19 05:55 UTC クラウド kaito2（持ち主 k02）：act bot 3本に2本で砦の段の討ち取り0。描かずの足跡で、段の十五〜三十秒、本人がまだ百歩先の野にいて
      //   砦の内に味方0人なのに、鉄砲組と殿の二十五人が一斉に崩れていた（米野から砦への道筋へ退く兵が砦の脇を駆け抜け、その怯えが移る）。
      //   本人が木戸の四十歩内に来るまでは砦の二組は崩れない（柵の内の殿は持ち場を守る。数・強さは変えない。来れば共通の崩れのまま）
      const far = !(P?.alive && (inFort(P.pos) || Math.hypot(P.pos.x - FORT_GATE.x, P.pos.z - FORT_GATE.z) < 40));
      for (const q of C.groups) if (q.count && !q.routed && q.order !== 'retreat') { if (far) { q.noRout = true; q._k02hold = true; if (q.morale < 70) q.morale = 70; } else if (q._k02hold) { q._k02hold = false; q.noRout = false; } }
      if (near && !F.k02GateCry) { F.k02GateCry = true; rt.say('新加納の殿', '木戸へ寄せたぞ。撃て、近づけるな', 3); }
      // 12/05 05:10 UTC クラウド（持ち主 k02・K582）：act bot --mobile 328秒「崩れた部隊が、また戦っている」★2回（新加納の鉄砲組・殿 号令 flee）＝
      //   崩れてから背を向けるまでの踏みとどまり（routIn 最長三秒）の間に、砦の内で兵が本人を狙い直していた。崩れた二組は狙いを拾わせない（数・強さ・逃げる順は変えない）
      // 11/18 14:50 UTC クラウド（持ち主 k02）：act bot「489秒 木戸の内（印）に着いて6秒なにも起きない」＝殿は砦の奥で構えたまま、本人は空いた木戸の内に立っていた。
      //   本人が木戸を抜けて砦の内へ入ったら、殿の組が一度だけ声を上げて本人へ槍を入れに出る（数・強さは変えない。崩れの判定は共通のまま）
      if (P?.alive && inFort(P.pos) && !F.k02InCry) {
        F.k02InCry = true;
        const tg = C.groups.find((q) => q.name === '新加納の殿');
        // 15:05 UTC：act bot「砦の段で七人を無傷で討った」。打って出た殿の侍の刃を、本人に当たる分だけ六割に（戦の既定は三割。命の六割半で放す huntPlayer の組は九割のまま）
        if (tg && !tg.routed && tg.count) { tg.order = 'attack'; tg.aggro = 30; if (!(tg.dmgMultPlayer > 0.6)) tg.dmgMultPlayer = 0.6; }
        rt.say('新加納の殿', '木戸を破られた！　槍を揃えて押し返せ！', 3);
      }
    }
    //   同じ踏みとどまりの間の狙い直しは北岸・米野の段でも起き得るので、段の組の全部に掛ける（05:20 UTC）
    if (C) for (const q of C.groups) if (q.routed && q.count) for (const u of q.units) if (u.alive && !u.fleeing && !u.lastStand && (u.target || u.atk)) { u.target = null; u.atk = null; u.swing = null; u.bind = null; }
    if (C && F.dp.i >= 2 && F.dp.i <= 4) otsukaTick(rt, C);
    crossFriends(rt);
    paceFriends(rt, dt);
    k02CatchRun(rt, dt);
    k02GunShield(rt, C);
    guideTick(rt);
    // 12/05 14:55 UTC クラウド kaito2（持ち主 k02）：山内の手は浅瀬の半ば（持ち場 z=0）で立ち止まり、北岸の鉄砲に撃たれ続けて23→1人（描かずの足跡3本に2本）。
    //   遠い隊は持ち場へ歩くだけで斬りかからない（farSim）ので、浅瀬の半ばへ着いたら持ち場を北岸の織田勢の前（z=-34）へ移して押し渡らせる。
    //   渡る兵は他の四隊と同じく刃を受けにくく（defMult 1.5）。史実も山内勢は東の浅瀬を渡りきった。
    if (F.east && !F.eastCross && !F.eastGo && F.east.count && F.east.center().z < 6) { F.eastCross = true; F.east.anchor = { x: 80 * WD, z: -34 * WD }; F.east.defMult = 1.5; }
    // 河田の手が北岸へ渡ったら、東の浅瀬の山内の手も北岸を米野へ寄せる（自分だけが目標へ向かわない。AQ7）
    if (F.east && F.dp && F.dp.i >= 4 && !F.eastGo) { F.eastGo = true; F.east.anchor = { x: YONENO.x + 34, z: YONENO.z + 4 }; }
    if (F.east && F.dp && F.dp.i >= 6 && !F.eastGo2) { F.eastGo2 = true; F.east.anchor = { x: SHINKANO.x + 26, z: SHINKANO.z + 20 }; }
    // 11/19 09:00 UTC クラウド kaito2（持ち主 k02）：砦の段で本人が来る前に山内の手（刃0.35）が砦の東から殿を削る → 本人が木戸の内で討ち始めるまでは四隊と同じ0.25
    // 12/27 22:10 UTC クラウド（持ち主 k02・砦の段の命の足跡 _k02_fh.mjs 五本）：k02FortHold は paceFriends が一秒ごとに書くが、続きの段（k652m）に入ると
    //   paceFriends は頭で返るので、砦の段の最後の値（弱め true）が戦の終わりまで残り、山内の手の刃が続きの段の間ずっと0.25のままだった（五本に三本）
    //   → 続きの段では弱めの印を下ろし、山内の手を砦の前と同じ0.35へ戻す（数・兵の出し入れは同じ・?k1227fs=0 で前）
    // 12/27 22:20 同じ根：四隊（長吉・浅野・一柳ほか）の刃も砦の段の0.25が続きの段に残り、ほかの回の0.3（本人から遠い時の値）とまちまち → 0.3 にそろえる（?k1227ft=0 で前）
    if (!K1227FS_OFF && F.k652m === 'on') { F.k02FortHold = false; if (F.east && F.east.dmgMult === 0.25) F.east.dmgMult = 0.35; if (!K1227FT_OFF) for (const g of [F.mine, F.nagayoshi, F.asano, F.hitotsu]) if (g && g.dmgMult === 0.25) g.dmgMult = 0.3; }
    else if (F.east && F.dp && F.dp.i === 6) F.east.dmgMult = F.k02FortHold ? 0.25 : 0.35;
    // 12/20 02:30 UTC クラウド（持ち主 k02・act bot --mobile 0220 の足跡）：砦の後の続きの段（455〜757秒）に山内の手（十五〜十九）が砦の南東 (-75,-207) で
    //   持ち場のまま三百秒止まり、本人と戦う所（砦の北 z −300〜−358）から八十〜百二十m 離れていた（左右に戦う味方の軍勢が見えない）。
    //   → 続きの段（k780 の段）の間、本人から五十五m より離れたら持ち場を本人の東（砦の東の外）へ移して寄せる（数・刃は同じ。?k1220yu=0 で前）
    if (!K1220YU_OFF && F.east && F.eastGo2 && rt._k780j && !rt._k780j.done && F.east.count && !F.east.routed && (rt._k02yuT = (rt._k02yuT || 0) - dt) <= 0) {
      rt._k02yuT = 6;
      const P = rt.player.u.pos, c = F.east.center();
      if (c && Math.hypot(c.x - P.x, c.z - P.z) > 55) {
        F.east.anchor = { x: Math.max(P.x + 22, FORT_IN.x + 26), z: P.z + 6 }; F.east.dest = null; F.east.path = null; F.east.onArrive = null;
        F.east.order = 'attack'; F.east.seekRange = Math.max(F.east.seekRange || 0, 40);
        if (F.east._k02sp == null) F.east._k02sp = F.east.speed || 2.2;
        F.east.speed = Math.max(F.east._k02sp, 4.6);
      } else if (F.east._k02sp != null) F.east.speed = F.east._k02sp;
    }
    // 到着や斬り合いを待つ間に、戦全体の隠れた刻限で敗北へ送らない。
  },

  onKill(rt, v, k) {
    const F = rt.flags;
    if (v.team === 1) F.ek++; else F.ak++;
    // 名のある将は本人の手で討った時だけ手柄（傷の四分の一を与えていれば本人の討ち取り。army_combat.js の kill）
    const mine = !!(k && k.isPlayer);
    if (v.name === '飯沼長資') F.iinumaDown = true;
    if (v.name === '飯沼長資' && mine) rt.award((t) => { t.special = { label: '飯沼長資を討ち取った', pts: 20 }; }, '飯沼長資を討ち取った');
  },
  onRout(rt, g) {
    if (!(g.team === 1 && g.name)) return;
    // 11/11 遊び直し：同じ崩れを「北岸の鉄砲組が崩れた！」と十数秒後の使番「北岸の鉄砲組、崩れたぞ」で二度言っていた。
    //   備に結んだ組は戦況の知らせ（senkyo）と同じ鍵で一度だけ言う（後の使番の知らせは出ない）
    if (g.sonae && g.sonae.id) { notice(rt, `rout:${g.sonae.id}`, `${g.name}が崩れた！`, { warn: true }); return; }
    rt.say('足軽', `${g.name}が崩れた！`, 2.5);
  },
};

// 織田勢の減りは討たれた数だけ（池田の組の首およそ五百。井伊直政の報告）。前は一人で二十五減らし、新加納の前に 0 になっていた（11/6）
// 12/12 クラウド k02 持ち主（okashii_1000_tokugawa T77「敵3,000が13分で1,500しか減らず、勝ったのに最後まで半分残る」）：一人討つごとの減りを五→八に
//   （十三分の流れで討たれる三百人ほどで残り六百ほど＝岐阜の城へ逃げ込んだ残り。?k1212f=0 で前）
const K1212F = typeof location !== 'undefined' && /[?&]k1212f=0\b/.test(location.search) ? 5 : 8;
k02_kawada.force = (rt) => ({ a: Math.round(18000 - (rt.flags.ak || 0) * 10), a0: 18000, b: Math.max(0, 3000 - (rt.flags.ek || 0) * K1212F), b0: 3000 });
// 開戦の札：両軍の数と二三行（五4・十二1）
{ const hit0 = k02_kawada.onPlayerHit;
  k02_kawada.onPlayerHit = function (rt, t) { hit0?.call(this, rt, t); if (rt.flags.k02KitaArr != null && !rt.flags.northBroke && t.team !== rt.player.u.team && !t.isStruct && !t.civ) rt.flags.k02KitaAct = true; }; }
k02_kawada.introSides = { a: '東軍一万八千', b: '織田三千' };   // 「織田勢　三千」は札の幅で「三千」が次の行へ落ちた（iPhone 横で撮って確かめた）
k02_kawada.introText = '岐阜城の織田秀信を攻めるため、東軍は木曽川を渡る。北岸の鉄砲の前で浅瀬を越え、米野村と新加納の砦の織田勢を破れ。';
k02_kawada.sides = { a: { name: '東軍', mon: 'ageha' }, b: { name: '織田勢', mon: 'oda' } };
// 旧暦八月二十二日は今の九月二十九日（秋）。刻は空の移ろいに合わせる（明け方の渡河→昼の米野→昼過ぎの新加納）
k02_kawada.date = (rt) => { const k = rt && rt.world && rt.world.timeKey; return `慶長五年（1600）八月二十二日　秋・${k === 'afternoon' ? '昼過ぎ' : k === 'day' ? '昼' : '明け方'}`; };
// 12/05 20:56 UTC クラウド k02 持ち主（せっかち bot --mobile 398秒「飛ばせない台詞が長く続いた（25秒・段 end）」★★）：勝った後の締めの台詞と三十秒の余韻。
//   樫井・天王寺と同じく、勝って終わった後は戦後の札へ進める（負けの時は今まで通り）
const k02WinSkip = (rt) => rt.over && rt.flags.ending && rt.tracker?.main === true && rt.phase === 'end';
// 12/27 04:25 UTC クラウド（持ち主 k02・K1497「易しい段を続けない」）：act bot --mobile 描かず speed4 0402 の三本とも一言「ちょっと簡単すぎるかも」。
//   逆寄せの記録（556:送0 15人→577 討2→582:了本・586:送1 15人→601 討3→607:了本）で、十五人の波が本人の三〜四人で次へ移り、二波が五十秒で済んでいた
//   → 越前・有岡・木津川口と同じ共通の口（k780_jikan の def.k780DoneRate）で、次の波へ移るのは本人が波の四割（十五人なら六人）を討った時に。
//   人数・寄せ方・刃・描く物は同じ（兵の出し入れは触らない）。?k1227kdr=0 で前
if (!/[?&]k1227kdr=0(&|$)/.test(globalThis.location?.search || '')) k02_kawada.k780DoneRate = 0.4;
k02_kawada.k780Resume = (rt) => {
  if (!rt.flags.k02AwaitWave) return false;
  rt.flags.k02AwaitWave = false;
  k02_kawada.win(rt);
  return true;
};
const K1219FB_OFF = typeof location !== 'undefined' && /[?&]k1219fb=0\b/.test(location.search);
const K1219TG_OFF = typeof location !== 'undefined' && /[?&]k1219tg=0\b/.test(location.search);
const K1226IK_OFF = typeof location !== 'undefined' && /[?&]k1226ik=0\b/.test(location.search);
const K1219GC_OFF = typeof location !== 'undefined' && /[?&]k1219gc=0\b/.test(location.search);
const K1219RG_OFF = typeof location !== 'undefined' && /[?&]k1219rg=0\b/.test(location.search);
const K1219IP_OFF = typeof location !== 'undefined' && /[?&]k1219ip=0\b/.test(location.search);
const K1219DL_OFF = typeof location !== 'undefined' && /[?&]k1219dl=0\b/.test(location.search);
const K1219NG_OFF = typeof location !== 'undefined' && /[?&]k1219ng=0\b/.test(location.search);
const K1219YM_OFF = typeof location !== 'undefined' && /[?&]k1219ym=0\b/.test(location.search);
const K1219FL_OFF = typeof location !== 'undefined' && /[?&]k1219fl=0\b/.test(location.search);   // 12/19 角の点の行き来（角→行き先も柵を跨ぐ時は次の角を回る道のりで数える）
const K1219FC_OFF = typeof location !== 'undefined' && /[?&]k1219fc=0\b/.test(location.search);   // 12/19 12:50 角の点の行き来（K1219FL）を直して既定で入り・?k1219fc=0 で前
// K1219FC_OFF = !(typeof location !== 'undefined' && /[?&]k1219fc=1\b/.test(location.search));   // 12/19 12:32 act bot 三本目で本人が新しい南東の角の点 (-106,-276) に四十秒止まり〔失〕→ 既定は切り、?k1219fc=1 で試す
const K1219NW_OFF = typeof location !== 'undefined' && /[?&]k1219nw=0\b/.test(location.search);
const K1219YF_OFF = typeof location !== 'undefined' && /[?&]k1219yf=0\b/.test(location.search);
const K1219YK_OFF = typeof location !== 'undefined' && /[?&]k1219yk=0\b/.test(location.search);
const K1224WH_OFF = typeof location !== 'undefined' && /[?&]k1224wh=0\b/.test(location.search);
const K1225KE_OFF = typeof location !== 'undefined' && /[?&]k1225ke=0\b/.test(location.search);
const K1225HK_OFF = typeof location !== 'undefined' && /[?&]k1225hk=0\b/.test(location.search);
const K1224GK_OFF = typeof location !== 'undefined' && /[?&]k1224gk=0\b/.test(location.search);
const K1228EZ_OFF = typeof location !== 'undefined' && /[?&]k1228ez=0\b/.test(location.search);   // 12/28 命四割未満の刃の和らげ 0.12→0.2（K1497・act bot 九本とも倒れ0）
const K1224AL_OFF = typeof location !== 'undefined' && /[?&]k1224al=0\b/.test(location.search);   // 12/24 段2 で本人が一人で柵の口に居る間は刃を和らげる
const K1224GT_OFF = typeof location !== 'undefined' && /[?&]k1224gt=0\b/.test(location.search);   // 12/24 段2 の旗本は柵の口の三十五m 内に留まる
const K1219MV_OFF = typeof location !== 'undefined' && /[?&]k1219mv=0\b/.test(location.search);
const K1226MH_OFF = typeof location !== 'undefined' && /[?&]k1226mh=0\b/.test(location.search);   // 12/26 クラウド 河田の持ち主：?k1226mh=0 で馬の本人の渡りの前の置き方に
const K1226WT_OFF = typeof location !== 'undefined' && /[?&]k1226wt=0\b/.test(location.search);   // 12/26 クラウド 河田の持ち主：?k1226wt=0 で渡りの先に居る隊が徒歩の本人を待たない前の置き方に
const K1226FD_OFF = typeof location !== 'undefined' && /[?&]k1226fd=0\b/.test(location.search);   // 12/26 クラウド 河田の持ち主：?k1226fd=0 で渡りの四隊の行き先が浅瀬の縁に出る前の置き方に
const K1227FT_OFF = typeof location !== 'undefined' && /[?&]k1227ft=0\b/.test(location.search);   // 12/27 クラウド 河田の持ち主：?k1227ft=0 で続きの段に四隊の刃が砦の段の0.25のまま残る前の動きに
const K1227FS_OFF = typeof location !== 'undefined' && /[?&]k1227fs=0\b/.test(location.search);   // 12/27 クラウド 河田の持ち主：?k1227fs=0 で続きの段に砦の段の弱めの印と山内の手の刃0.25が残る前の動きに
const K1227FH_OFF = typeof location !== 'undefined' && /[?&]k1227fh=0\b/.test(location.search);   // 12/27 クラウド 河田の持ち主：?k1227fh=0 で砦の段に本人の命が五割を切っても味方の弱めと殿の待ちを外さない前の動きに
const K1227FK_OFF = typeof location !== 'undefined' && /[?&]k1227fk=0\b/.test(location.search);   // 12/27 クラウド 河田の持ち主：?k1227fk=0 で砦の殿が本人の入った途端に崩れる前の動きに
const K1227FW_OFF = typeof location !== 'undefined' && /[?&]k1227fw=0\b/.test(location.search);   // 12/27 クラウド 河田の持ち主：?k1227fw=0 で砦の段に本人が遠い間も隊が先に砦へ寄る前の動きに
const K1226L4_OFF = typeof location !== 'undefined' && /[?&]k1226l4=0\b/.test(location.search);   // 12/26 クラウド 河田の持ち主：?k1226l4=0 で米野の段の遅れの間合いを前の二十二m に
const K1226WC_OFF = typeof location !== 'undefined' && /[?&]k1226wc=0\b/.test(location.search);   // 12/26 クラウド 河田の持ち主：?k1226wc=0 で米野の段の寄せの行き先が柵を跨ぐ前の置き方に
const K1226WR_OFF = typeof location !== 'undefined' && /[?&]k1226wr=0\b/.test(location.search);   // 12/26 クラウド 河田の持ち主：?k1226wr=0 で柵を跨ぐ兵を皆柵の口へ寄せる前の道に
const K1226XN_OFF = typeof location !== 'undefined' && /[?&]k1226xn=0\b/.test(location.search);   // 12/26 クラウド 河田の持ち主：?k1226xn=0 で北の筋を渡り切った印を前の線（−8 * WD）に
const K1226XA_OFF = typeof location !== 'undefined' && /[?&]k1226xa=0\b/.test(location.search);   // 12/26 クラウド 河田の持ち主：?k1226xa=0 で渡りの先に居る隊を本人の方へ戻す前の置き方に
const K1225LN_OFF = typeof location !== 'undefined' && /[?&]k1225ln=0\b/.test(location.search);   // 12/25 クラウド 河田の持ち主：?k1225ln=0 で川の南の味方を道の一筋へ寄せる前の形に戻す
const K1226X2_OFF = typeof location !== 'undefined' && /[?&]k1226x2=0\b/.test(location.search);   // 12/26 クラウド 河田の持ち主：?k1226x2=0 で段2 の渡りを前（四隊は中洲の縁で待つ）に戻す
const K1225CX_OFF = typeof location !== 'undefined' && /[?&]k1225cx=0\b/.test(location.search);   // 12/25 クラウド 河田の持ち主：?k1225cx=0 で渡りの四隊の行き先の置き直しを前の下知の掛け直しに戻す
const K1220WS_OFF = typeof location !== 'undefined' && /[?&]k1220ws=0\b/.test(location.search);   // 12/20 逆寄せの波の弓・鉄砲は本人の十m 内で脇差を抜く
const K1220YU_OFF = typeof location !== 'undefined' && /[?&]k1220yu=0\b/.test(location.search);   // 12/20 続きの段で山内の手を本人の東へ寄せる
const K1213FG_OFF = typeof location !== 'undefined' && /[?&]k1213fg=0\b/.test(location.search);
const K1212YS_OFF = typeof location !== 'undefined' && /[?&]k1212ys=0\b/.test(location.search);
const K1212YF_OFF = typeof location !== 'undefined' && /[?&]k1212yf=0\b/.test(location.search);
// 本人の r 歩の内に生きた敵がいるか（米野の押し出しの掛かりだけ・半秒に一度）
function k02NearFoe(rt, r) {
  const now = rt.t || 0;
  if (rt._k02nfT != null && now - rt._k02nfT < 0.5) return rt._k02nfV;
  rt._k02nfT = now;
  const P = rt.player.u.pos;
  let v = false;
  for (const q of rt.army.groups) {
    if (q.team !== 1 || !q.count || q.routed) continue;
    for (const u of q.units) if (u.alive && Math.abs(u.pos.x - P.x) < r && Math.abs(u.pos.z - P.z) < r) { v = true; break; }
    if (v) break;
  }
  return (rt._k02nfV = v);
}
const K1212YF2_OFF = typeof location !== 'undefined' && /[?&]k1212yf2=0\b/.test(location.search);
// 12/12 05:10 UTC クラウド k02 持ち主（okashii_1000_tokugawa T75「最後の『取って返す敵の新手を退けよ』で、渡り終えた川の中へ戻されている」）：
//   共通の逆寄せの出所（spawn_sight.js k830WaveSpot）はカメラの側（本人の後ろ＝南の木曽川の方）から先に選ぶので、波が川の方から来てピンが南へ戻った。
//   取って返すのは岐阜の城の方（北）なので、本人の北（左右七十度まで）の歩ける陸で、塀を挟まず、なるべく画面に見えない所から寄せる。無ければ共通の選び（?k1212w=0 で前）
const K1212W_OFF = typeof location !== 'undefined' && /[?&]k1212w=0\b/.test(location.search);
const K1212WB_OFF = typeof location !== 'undefined' && /[?&]k1212wb=0\b/.test(location.search);   // 逆寄せの波へ bot が寄る手の前（botBrain の 12/12 07:45）
// 12/12 11:05 UTC クラウド k02 持ち主（okashii_1000_tokugawa T73「誰もいない草原を馬で一人走るだけが100秒続く」）：act bot の足跡で終の逆寄せ（741〜819秒）の間、
//   本人の三十m 内の味方が 6〜19 人＝続きの段の間だけ付いていた近い味方の三組（k652_escort.js）が逆寄せでは外れていた → 逆寄せの間も三組を脇に付ける（?k1212es=0 で前）
const K1212ES_OFF = typeof location !== 'undefined' && /[?&]k1212es=0\b/.test(location.search);
const K1212NT_OFF = typeof location !== 'undefined' && /[?&]k1212nt=0\b/.test(location.search);   // 退いた将の名札を隠す前（下の hideNameTag）
const K1212FG_OLD =typeof location !== 'undefined' && /[?&]k1212fg=0\b/.test(location.search);   // 砦の鉄砲組の囲みの和らげの前（下の 12/12 07:30）
const K1212YR_OFF = typeof location !== 'undefined' && /[?&]k1212yr=0\b/.test(location.search);   // 米野の三つが済んでも村の五十歩へ戻るまで段を閉じない前（yoneno・12/12 21:55）
const K1212MT_OLD = typeof location !== 'undefined' && /[?&]k1212mt=0\b/.test(location.search);   // 米野の段の中で任務を書き換えない前（yoneno・12/12 14:20）
const K1212FL_OLD = typeof location !== 'undefined' && /[?&]k1212fl=0\b/.test(location.search);   // 命四割未満の一太刀の床の和らげの前（上の floorGmMin・12/12 13:45）
k02_kawada.k780WavePlace = (rt, P) => {
  if (K1212W_OFF || !P) return null;
  const W = rt.world, lim = (W?.def?.moveLim || 250 * WD) - 8, wd = W?.waterDepthAt?.bind(W);
  const ok = (q) => {
    if (Math.abs(q.x) > lim || Math.abs(q.z) > lim) return false;
    if (W?.walkable?.(q.x, q.z) === false || (wd && wd(q.x, q.z) > 0.3)) return false;
    for (let j = 1; j < 10; j++) { const x = q.x + (P.x - q.x) * j / 10, z = q.z + (P.z - q.z) * j / 10; if (W?.walkable?.(x, z) === false || (wd && wd(x, z) > 0.3)) return false; }
    try { if (rt.army?.wallBetween?.(q, -1, P)) return false; } catch (e) { return false; }
    return true;
  };
  const seen = (q) => { const c = rt.camera; if (!c) return false; const v = new THREE.Vector3(q.x, (W?.heightAt?.(q.x, q.z) || 0) + 1.5, q.z).project(c); return v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1; };
  // 12/19 09:55 UTC クラウド（持ち主 k02・act bot --mobile 0934：逆寄せの一波が本人の五十六→二十六m を四十五秒かけて寄る間に味方に二十三→六人へ削られ本人の討0・
  //   二波も討2・★『14分で13人』）→ 見えない出所は近い順（四十五m から）に選び、味方の間を歩く道のりを縮める。見える所しか無い時は前の通り遠い順（目の前に湧かせない）。?k1219wn=0 で前
  const near1st = !/[?&]k1219wn=0\b/.test(typeof location !== 'undefined' ? location.search : '');
  let any = null;
  for (const k of near1st ? [45, 55, 65, 80] : [80, 65, 52, 40]) for (const a of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2]) {
    const q = { x: P.x + Math.sin(a) * k, z: P.z - Math.cos(a) * k };
    if (!ok(q)) continue;
    if (!seen(q)) return q;
    if (!any || near1st && k > any.k) any = { x: q.x, z: q.z, k };
  }
  return any && { x: any.x, z: any.z };
};
// 12/12 05:25 UTC 同じ持ち主：出所を決めた波は寄せる先（anchor）が出所のままで、act bot 3本に2本で波が出所に立ち止まり（止60）本人の討ち 0〜1
//   → 今福と同じく、三秒ごとに波の寄せる先を本人の辺りへ。波の兵は本人でない刃を三割五分に（味方の大軍が先に斬り尽くさない。数・強さ・本人への刃は同じ）
// 12/19 23:45 UTC クラウド（持ち主 k02・終の逆寄せで波が本人から離れていく）：act bot --mobile 描かず 2322-2 で一波目が本人の三十二→四十五→五十二→七十七m と
//   遠ざかり（波は手前の味方の組へ寄って斬り合う）、波ごとの本人の討 0〜1。→ 天王寺と同じ共通の口（k780_jikan の def.k780FocusMe）で、
//   波が本人の五十m 内に着いた後、本人が波の四分の一を討つまでは寄せる的を本人に（本人の五m 内に波の兵が五人より多い間は外す）。数・強さ・出所は同じ。?k1219ff=0 で前
// 12/24 13:05 UTC クラウド（持ち主 k02・act bot --mobile 描かず 1244 の逆寄せ）：二波目が本人の百二十五→六十五m まで寄った所で止まり（間の味方と斬り合う）、
//   五十m に着かないので的が本人にならず、六十秒そのまま本人の六十五〜七十六m 先に立って次の波へ（波の本人の討3）。
//   → 出て二十五秒たっても五十m に着かない波も、着いた波と同じく寄せる的を本人に（数・強さ・出所は同じ・?k1224fa=0 で前）
const K1224FA_OFF = typeof location !== 'undefined' && /[?&]k1224fa=0\b/.test(location.search);
const K1227CR_OFF = typeof location !== 'undefined' && /[?&]k1227cr=0\b/.test(location.search);   // 12/27 段2 の渡りで本人より後ろの兵の駆けの上限を六に
const K1228FR_OFF = typeof location !== 'undefined' && /[?&]k1228fr=0\b/.test(location.search);   // 12/28 砦の段の頭で本人より後ろの兵の駆けの上限を六に
const K1227IA_OFF = typeof location !== 'undefined' && /[?&]k1227ia=0\b/.test(location.search);   // 12/27 札のある間の飯沼は本人の刃だけ通す
const K1224IM_OFF = typeof location !== 'undefined' && /[?&]k1224im=0\b/.test(location.search);   // 12/24 一騎打ちの後の飯沼は間合いの外なら本人の所へ寄る
k02_kawada.k780FocusMe = (rt, W) => {
  if (/[?&]k1219ff=0\b/.test(typeof location !== 'undefined' ? location.search : '') || (W.arr == null && (K1224FA_OFF || rt.t - W.t0 < 25)) || (rt.stats?.kills || 0) - W.k0 >= Math.max(3, Math.ceil(W.n * 0.25))) return false;
  const P = rt.player.u.pos; let n = 0;
  for (const v of W.g.units) if (v.alive && !v.fleeing && Math.abs(v.pos.x - P.x) < 5 && Math.abs(v.pos.z - P.z) < 5 && ++n > 5) return false;
  return true;
};
k02_kawada.k780WaveTick = (rt, wave, dt) => {
  if (K1212W_OFF) return;
  wave.k02T = (wave.k02T || 0) - dt;
  if (wave.k02T > 0) return;
  wave.k02T = /[?&]k1219wd=0\b/.test(typeof location !== 'undefined' ? location.search : '') ? 3 : 1;
  // 12/19 04:15 UTC クラウド（持ち主 k02・act bot --mobile 3本の逆寄せ：波は本人の十六〜二十八m 先で三十秒に二十五→四人と味方に削られ、本人の討 0〜3）→ 本人でない刃を二割に。?k1219wt=0 で前
  const tk = /[?&]k1219wt=0\b/.test(typeof location !== 'undefined' ? location.search : '') ? 0.35 : 0.2;
  // 12/19 19:50 UTC クラウド（持ち主 k02・18:45 の照らしの続き：波は本人の二十八〜四十m 先で二十七秒に十六人『倒れ』、本人でない刃を二割→一割にしても減り方が変わらなかった）
  //   → 元は共通の遠くの押し合いの損耗（army_quality.js の k708Melee）：本人から離れて姿を省いた兵は損耗が溜まる限り届く味方に打たれ続ける（一合で倒れなくても損耗を三分の一しか使わない）。
  //   今福の控えの先手と同じく、波の兵はこの損耗で倒さない（noQualityLoss）。本物の斬り合い・本人の刃・数と強さは同じ。?k1219ql=0 で前
  const nq = !/[?&]k1219ql=0\b/.test(typeof location !== 'undefined' ? location.search : '');
  // 12/19 20:00 UTC 同じ持ち主（act bot --mobile 1941 の倒し手の写し：波の兵の倒れ五十三のうち、本人0・組1・残り五十二は姿のある味方の足軽と侍の本物の刃で、
  //   本人の五〜二十五m 内で倒れていた＝本人の脇に付く三組と手勢が先に寄って二割の刃でも斬り尽くす）→ 本人の八m より外にいる波の兵は、本人でない刃を二割→四分（一秒ごとに見直す）。
  //   本人の八m 内へ来た兵は二割のまま（本人の横で味方も斬る）。?k1219wd=0 で前
  const wd = !/[?&]k1219wd=0\b/.test(typeof location !== 'undefined' ? location.search : '');
  const p = rt.player?.u?.pos;
  for (const u of wave.g.units) if (u.alive && !u.fleeing) {
    u.takeNonPlayer = wd && p && tk < 0.3 && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 8 ? 0.04 : tk;
    if (nq) u.noQualityLoss = true;
    // 12/20 02:45 UTC クラウド（持ち主 k02・act bot --mobile 0234 の足跡・三秒ごと）：逆寄せの波の弓六のうち四〜六が本人に寄られて背を向けて下がり続け（bowBack）、
    //   本人が寄るたびに波が同じだけ退いて見えた（0136 で百五十m 追った元の一つ）。逆寄せは斬り込みの波なので、本人の十m 内へ来た弓・鉄砲は
    //   越前（b_echizen の寄せ）と同じく脇差を抜いて斬り合う（数・強さ・出所は同じ。?k1220ws=0 で前）
    if (!K1220WS_OFF && p && (u.type === 'bow' || u.type === 'gun') && !u.sidearm && !u.mounted && !u.perch && u.hand &&
        Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 10) rt.army.drawSidearm(u);
  }
  // 20:05 UTC 同じ持ち主（act bot --mobile 1951：上の四分にしても波の倒れ七十三のうち味方の刃が六十七＝命二十〜二十六の足軽が八m 内で二割の刃を受けて削れ、外へ出て細い刃で倒れる）
  //   → 波の組に鳥取と同じ共通の口（army_combat strike の t.group.npcTakeMult）を足し、本人でない兵の刃を三割五分に。本人の刃・本人が受ける刃・数は同じ。?k1219wm=0 で前
  if (wd && !/[?&]k1219wm=0\b/.test(typeof location !== 'undefined' ? location.search : '')) wave.g.npcTakeMult = 0.35;
  if (p && !wave.g.routed) wave.g.anchor = { x: p.x, z: p.z };
};
// 12/19 10:00 UTC クラウド（持ち主 k02・act bot --mobile 0942 二本：終の逆寄せの波が五〜七人ずつ八波＝兵の上限（250）を戦の残りの味方の大軍が埋め、
//   共通の空き（上限−生きた兵の全部）で最少の波になっていた。kaito「敵はちょびちょび湧かせず、まとまった数で押し寄せる」に背く）
//   → 波を送る時だけ、本人から九十m より遠く画面の外の名無しの味方（筋書きの将・本人の手勢・斬り合う者・組の三人は残す）を、波十八の空きの分だけ遠景へ退かせる
//   （despawn＝討ち取りに数えない。本物の兵の総数は上限を越えない・見える兵は消さない）。?k1219wl=0 で前
k02_kawada.k780Live = (rt, all) => {
  if (/[?&]k1219wl=0\b/.test(typeof location !== 'undefined' ? location.search : '') || !rt.army?.despawn) return all;
  const want = all - (250 - 2 - 18);
  if (want <= 0) return all;
  const P = rt.player.u.pos, tm = rt.player.u.team, pick = [];
  for (const u of rt.army.units) {
    if (!u.alive || u.gone || u.team !== tm || u.isPlayer || u.name || u.type === 'busho' || u.isStruct || u.civ || u.keep || u.mustLive || u.invuln || u.isStandard || u.atk || u.swing || u.target) continue;
    // 12/25 クラウド（持ち主 k02・全アカウントの一番の禁止「映っている兵が消えるのは一切禁止」）：前は九十m より遠ければ映っていても外していた → 画面の外の兵だけ（?k1225vk=0 で前）
    if (K1225VK_OFF ? (!u.offscreen && (u.camD ?? 0) < 90) : u.offscreen !== true) continue;
    const g = u.group; if (!g || g.isPlayerSquad || g.isRunner || (g.count || 0) <= 3) continue;
    const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (d < 90) continue;
    pick.push([u, d]);
  }
  pick.sort((a, b) => b[1] - a[1]);
  let freed = 0;
  for (const [u] of pick) { if (freed >= want) break; if ((u.group.count || 0) <= 3) continue; rt.army.despawn(u); freed++; }
  if (freed && rt._k780j) (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:k02遠${freed}`);
  return all - freed;
};
k02_kawada.canSkip = (rt) => (k02WinSkip(rt) ? '戦後の札へ進む' : rt.phase === 'brief' && rt.t > 3 && !rt.flags.begun ? '渡河を始める' : '');
// 渡河だけを始める。台詞まで一斉に早送りすると、知らせが重なって読めなくなる。
k02_kawada.skip = (rt) => { if (k02WinSkip(rt)) { rt.endT = 0; return; } if (rt.phase === 'brief' && rt.t > 3 && !rt.flags.begun) k02_kawada.begin(rt); };
k02_kawada.history = '慶長五年（1600）八月、清洲に集まった東軍は、岐阜城の織田秀信を攻めるため木曽川を越えて美濃へ入ることにした。二十二日、池田照政（のちの輝政）・浅野幸長・山内一豊らが河田の渡しから、福島正則・黒田長政・細川忠興らが下流の尾越（起の渡し）から渡った。河田の北岸には織田方の木造長政・百々綱家らが鉄砲を並べて守り、下流の米野村と北の新加納にも構えがあった（秀信は川手の閻魔堂の本陣）。東軍はおよそ一万八千、織田勢はおよそ三千。東軍は明け方に渡って中洲の小屋場島に陣を張り、北の筋も渡って、昼に米野で戦った。一柳直盛の家来・大塚権太夫が一番に渡ったが、若武者の飯沼長資に討たれ、飯沼もここで討ち死にした。木造と百々は岐阜城へ退いた。織田勢は新加納でも防いだが破れ、秀信も岐阜城へ退いた。翌日の岐阜城攻めへ続く。\n木曽川の流れは当時と今とで大きく違い、川島の辺りは幾筋にも分かれて中洲を抱いていた。';
// 名簿の武将は段の組にだけ出す（名のある武将の自動の配置で、東の浅瀬の組にもう一人の木造の将が出ていた。BK5）
k02_kawada.bushou = [{ name: '木造長政', g: /木造長政/, at: Infinity }, { name: '百々綱家', g: /綱家/, at: Infinity }, { name: '飯沼長資', g: /長資/, at: Infinity }];

// ---- 行き先の印：段ごとに一か所に決めて動かさず、距離を添える（BK1・BK4・AW3） ----
// 柵越しの砦の中心ではなく、実際に通れる南の木戸を案内する。
// 11/17 クラウド：米野村の印を村の芯（百々の旗本が構える真ん中）に立てると、旗本に阻まれて着けない（act bot「180秒で最も近づけたのは24m」）。
//   戦いの前になる村の東の道の上（芯から二十歩・百々の退く判定の四十歩の内）へ立てる。
// 米野の段で本人が村の四十五歩の内にいるか（段の外は常に真）。待つ備の駆け出しと前を埋める備をこの内だけにする
// 11/18 同じく北岸の段（②）も、本人が柵の口の二十五歩の内か柵の内に来るまで（柵の手前で新手六十八人に止められ四十秒、段②が百五十秒）
function yonenoNear(rt) {
  const D = rt.flags.dp, p = rt.player?.u?.pos;
  if (!D?.on || !p || rt.flags.k652m === 'on') return true;
  if (D.i === 2) return insideNorthGuard(p) || Math.hypot(p.x - GATE.x, p.z - GATE.z) <= 25;
  // 砦の段（④）も、本人が木戸の十歩の内か砦の内に来るまで（木戸の前で味方を待つ十二歩より内。木戸の南二十歩で新手三十五人と八十秒斬り合い、段④が百五十秒）
  if (D.i === 6) return inFort(p) || Math.hypot(p.x - FORT_GATE.x, p.z - FORT_GATE.z) <= 10;
  return !(D.i === 4 && Math.hypot(p.x - YONENO.x, p.z - YONENO.z) > 45);
}
const YONENO_GO = { x: YONENO.x + 20, z: YONENO.z + 1 };
const GOALS = [[ISLE, '小屋場島', 9], [GATE, '北岸の柵の口', 10], [GATE, '北岸の柵の口', 10], [YONENO_GO, '米野村', 10], [YONENO_GO, '米野村', 10], [FORT_ENTRY, '新加納の砦の木戸', 14], [FORT_ENTRY, '新加納の砦の木戸', 14]];
function goalNow(rt) {
  const F = rt.flags;
  // 始まりの札の上に行き先の▼を重ねない（物差し五の4・11/6 写真で重なっていた。札より先の一コマ目で印が立っていた）
  if (F.ending || F.k652m === 'on' || rt.hud?.introWaiting || rt.t < 1) return null;
  const i = !F.begun ? 0 : F.dp && F.dp.on ? F.dp.i : -1;
  // 11/18 21:50 UTC クラウド（持ち主 k02）：米野の段で本人が村の芯の四十四歩内（待つ備が本人へ駆け出す四十五歩＝yonenoNear と同じ戦いの場）へ入ったら、ピンも下ろす。
  //   矢印は三十歩内で消えるのに、ピンは村の東二十歩に立ったまま残り、本人は村の前三十〜四十歩で百々の備と斬り合う（act bot「米野村 180秒で最も近づけたのは16〜21m」）。出入りの揺れは六歩の幅で抑える
  const q = GOALS[i] || null, p = rt.player?.u?.pos;
  if (q && q[0] === YONENO_GO && p) {
    const d = Math.hypot(p.x - YONENO.x, p.z - YONENO.z);
    if (d < 44) F._k02InYoneno = true; else if (d > 50) F._k02InYoneno = false;
    if (F._k02InYoneno) return null;
  }
  return q;
}
function guideTick(rt) {
  if (k02Live !== rt) { k02Live = rt; const _r = rt; _r?.cleanupTasks?.add?.(() => { if (k02Live === _r) k02Live = null; }); }   // K481 cloud-28：戦を閉じたら手放す（残ると次の戦の間も兵・地形が丸ごと残った）
  // 一騎打ちの後、本人の手でだけ討てる間の飯沼に赤い印（頭上の印。字は将の名だけ）
  {
    // 12/12 クラウド（持ち主 k02・重さ）：全兵を毎コマ探していた（一騎打ちの後から戦の終わりまで）。見つけた将は持ち続け、探し直しは半秒に一度
    const F = rt.flags, want = F.otsukaDone && !F.iinumaDown && (!K1219IP_OFF || !F._k02IiFree);   // 12/19 15:15：札が外れた後も討つまで印を残す（?k1219ip=0 で前）
    if (!want) F._k02iiU = null;
    else if (!iiOk(F._k02iiU) && !(F._k02iiT > rt.t)) { F._k02iiT = rt.t + 0.5; F._k02iiU = rt.army.units.find((q) => q.alive && q.name === '飯沼長資') || null; }
    const iu = want && iiOk(F._k02iiU) ? F._k02iiU : null;
    if (iu && !rt.markers.some((m) => m.id === 'k02ii')) rt.marker('k02ii', () => iu.alive ? iu.pos : null, '飯沼長資', { red: true, group: iu.group });
    else if (!iu && rt.markers.some((m) => m.id === 'k02ii')) rt.unmark('k02ii');
  }
  const q = goalNow(rt), F = rt.flags;
  if (q === F.goalShown && (!q || rt.markers.some((m) => m.id === 'k02go'))) return;   // 段の印の同名消し（b_depth の dropSameMark）で消えても戻す
  F.goalShown = q;
  // 11/18 クラウド k365-cloud-09（cloud-44 の中学生 bot：段2で『北岸の柵の口』のピンへ真っすぐ歩き、中洲の東から北の筋の深みに阻まれて61m から寄れず1260秒）：
  //   北の筋の南にいて浅瀬の筋（x=-60）から外れている間は、ピンを浅瀬の筋の北の岸へ立て、渡ってから柵の口を指す
  const gateWay = (pt) => () => {
    const u = rt.player?.u;
    if (!u || u.pos.z <= NORTH.z + 12 || Math.abs(u.pos.x - FORDS[0].x) <= 6) return pt;
    const w = F._k02FordPin || (F._k02FordPin = { x: FORDS[0].x, z: 0 });
    w.z = NORTH.z + 6; return w;
  };
  // 12/28 09:20 UTC クラウド（持ち主 k02・01:25 の行の【次の手】段3 に柵の内の角で立ったまま）：段2 は柵の口の三十二m 内で明けるので、
  //   段3 の頭に本人が柵の南（例 (-83,-59)）に居ると、米野のピンへの真っすぐの道が西の柵（K02_PALS）を跨ぎ、柵の角で回る（0112 の一本 1261秒で失敗）。
  //   gateWay と同じ形で、本人から米野のピンへの筋が柵を跨ぐ間だけ、ピンを柵の口の北（柵を抜けた所）へ立て、抜けたら米野を指す（?k1228yg=0 で前）
  const yonenoWay = (pt) => () => {
    const u = rt.player?.u;
    if (K1228YG_OFF || !u || !crossPal(u.pos, pt)) return pt;
    // 01/02 10:20 UTC クラウド（持ち主 k02・bot 0831 の★★「122秒 米野村の印に着いて6秒なにも起きない・段4 内0」）：柵の口の北六m のピンは、着いたと数える十m の輪が柵の南四m まで掛かり、
    //   柵の南の口 (-120,-83) から米野への斜めの筋はまだ西の柵を跨ぐ（x −128）ので、ピンがそこで据わったまま動かなかった。
    //   ピンを柵の北十二m へ。十m の輪の内は必ず柵を抜けた所になり、着けばその場で米野を指す（?k0102gp=0 で前）
    const w = F._k02GatePin || (F._k02GatePin = { x: GATE.x, z: GATE.z - (K0102GP_OFF ? 6 : 12) });
    return w;
  };
  if (q) rt.marker('k02go', q[0] === GATE ? gateWay(GATE) : q[0] === YONENO_GO ? yonenoWay(YONENO_GO) : q[0], q[1], { h: 3 }); else rt.unmark('k02go');
}
const K1228YG_OFF = typeof location !== 'undefined' && /[?&]k1228yg=0\b/.test(location.search);
const K0102GP_OFF = typeof location !== 'undefined' && /[?&]k0102gp=0\b/.test(location.search);
k02_kawada.namedGuideMarkers = true;
k02_kawada.guideMarker = (rt) => {
  const q = goalNow(rt), p = rt.player.u.pos;
  if (!q) return null;
  // 距離だけで消すと、柵の九歩手前や砦の木戸の外で案内がなくなる。
  // 入口を通る目標は、柵を越え、砦の内へ入るまで案内を残す。
  if (q[0] === GATE) return insideNorthGuard(p) ? null : 'k02go';
  if (q[0] === FORT_ENTRY) return inFort(p) ? null : 'k02go';
  // 米野の印を越えて村の方へ斬り込んだ時に、印が背中の東へ戻らない（村の芯から三十歩の内は戦いの場）
  if (q[0] === YONENO_GO && Math.hypot(p.x - YONENO.x, p.z - YONENO.z) < 30) return null;
  return Math.hypot(p.x - q[0].x, p.z - q[0].z) < q[2] ? null : 'k02go';
};
k02_kawada.travelGuideLabel = (rt) => {
  const q = goalNow(rt), p = rt.player.u.pos;
  return q ? `${q[1]} ${Math.round(Math.hypot(p.x - q[0].x, p.z - q[0].z))}m` : '';
};

// 11/18 クラウド持ち主（act bot 410秒・無傷で十六人「歯ごたえがない」）：米野（段4）と砦（段6）で、本人から二十歩内の敵の組を一つだけ本人へ向ける
//   （根白坂・木津川口の huntPlayer と同じ形）。敵の数と強さは変えない。命が六割半を切ったら・柵を挟んだら・組が崩れたら放す。鉄砲組と一騎打ちの組は向けない。
const K1226GN_OFF = typeof location !== 'undefined' && /[?&]k1226gn=0\b/.test(location.search);
function k02GunNear(rt, F, P, di) {
  const G = F.northGun, H = F._hunter;
  if (K1226GN_OFF || di !== 2 || F.northBroke || !P) return false;
  if (H && H.units?.some((u) => u.alive && u.type === 'gun')) return true;   // 向けた組そのものに鉄砲が混じる（1344 は北岸の備 東 一 の鉄砲と足軽）
  if (!G || G.routed || !G.count) return false;
  const c = G.center();
  return Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 40;
}
const northHunt = (rt, P) => insideNorthGuard(P.pos) || Math.hypot(P.pos.x - GATE.x, P.pos.z - GATE.z) <= 40;
// 11/18 17:05 UTC クラウド（持ち主 k02）：描かずの足跡で、木造が退いた後も北岸の待つ備の新手が堤（x −50〜−90・村の東八十歩）で本人と百秒斬り合い、
//   米野村の印へ着けなかった（act bot「151秒 米野村 180秒で32m」）。退かせた新手が待つ備の駆け出し（depth_reserve の二十四歩内）で再び打って出ていた。
//   北岸が崩れた後、米野の段が済むまで、村の五十五歩より外の新手を毎秒退かせ続ける（砦の段の新手は触らない。数・強さは変えない）
function northLeftover(rt, F, dt) {
  if (!F.northBroke || F.ending || F.k652m === 'on' || !(F.dp?.on && F.dp.i <= 4) || (F._nlT = (F._nlT || 0) - dt) > 0) return;
  F._nlT = 1;
  const c = F._nlC || (F._nlC = { x: 0, y: 0, z: 0 });
  for (const q of rt.army.groups) {
    if (q.team !== 1 || q.name !== '新手' || !q.count || q.routed || q.order === 'retreat') continue;
    q.center(c);
    if (Math.hypot(c.x - YONENO.x, c.z - YONENO.z) <= 55) continue;
    q.stay = false; q.focus = null; q.fleeDir = { x: 0, z: -1 }; q.fleeSet = true; q.noRout = false; q.order = 'retreat'; q.morale = 0;
    for (const u of q.units) if (u.target) { u.target = null; u.aiT = 0; }
  }
}
// 11/21 21:50 UTC クラウド（持ち主 k02・K582）：main の act bot 1本が143秒で倒れた（鉄砲35で命65、向けた組を放した後も三十秒、
//   命六割台のまま百々綱家の後ろの備の侍に一太刀60を受けて倒れた）。本人の命が七割を切っている間は、向けた組でない敵の組の本人への刃を
//   三割までに抑える（数・強さ・味方への刃は変えない。七割へ戻れば元の倍へ）。砦の鉄砲組（_k02pScale）は自分の手で和らげるので触らない
function woundSoften(rt, F, dt) {
  if ((F._wsT = (F._wsT || 0) - dt) > 0) return;
  F._wsT = 0.25;
  const P = rt.player?.u;
  // 12/24 12:50 UTC クラウド（持ち主 k02・act bot --mobile 描かず 1105-2 で94秒に倒れた）：段2 で本人が気力のまま味方より先に一人で北岸の柵の口へ駆け込み、
  //   旗本・東の備の二十二人に八秒で命百→十五（命七割を切ってからの和らげでは間に合わない）。段2 で北岸が崩れる前、本人が柵の口の四十m 内に居て
  //   本人の十四m 内の味方が三人より少ない間は、命が七割より上でも深手の時と同じ刃の和らげ（三割）を掛ける（数・強さ・味方への刃は同じ・?k1224al=0 で前）
  let alone = false;
  if (!K1224AL_OFF && P?.alive && F.dp?.on && F.dp.i === 2 && F.k652m !== 'on' && !F.northBroke && Math.hypot(P.pos.x - GATE.x, P.pos.z - GATE.z) < 40) {
    let n = 0;
    for (const q of rt.army.groups) { if (q.team !== P.team || !q.count) continue; for (const u of q.units) if (u !== P && u.alive && Math.abs(u.pos.x - P.pos.x) < 14 && Math.abs(u.pos.z - P.pos.z) < 14 && ++n >= 3) break; if (n >= 3) break; }
    alone = n < 3;
  }
  const low = !!(P?.alive && (P.hp < P.maxHp * 0.7 || alone));
  if (!low && !F._wsOn) return;
  F._wsOn = low;
  for (const g of rt.army.groups) {
    if (g.team !== 1 || g._k02pScale != null) continue;
    // 後詰などの鉄砲も、深手の時は北岸の鉄砲と同じ一発の上限にする。
    // 北岸の三組は northGunSoft が管理し、それぞれの元の上限は回復時に戻す。
    if (g !== F.northGun && g !== F.northRear && g !== F.northGuard) {
      if (low) {
        if (!g._wsGunSet) { g._wsGunSet = true; g._wsGunPrev = g.gunCapPlayer; }
        g.gunCapPlayer = Math.min(P.hp < P.maxHp * 0.4 ? 0.25 : 0.5, g._wsGunPrev ?? 1);
      } else if (g._wsGunSet) { g.gunCapPlayer = g._wsGunPrev; g._wsGunPrev = undefined; g._wsGunSet = false; }
    }
    if (low && g !== F._hunter) {
      if (!g._wsSet) { g._wsSet = true; g._wsPrev = g.dmgMultPlayer; }
      // 11/22 クラウド（持ち主 k02・K582）：act bot 229秒で倒れた＝命33から百々綱家の旗本の侍の一太刀20（三割の刃）を十秒に五つ受けた。
      //   三割は米野の戦の刃（0.3）と同じで和らげになっていなかった。命が四割を切ったら一割二分まで下げる（数・強さ・味方への刃は変えない）
      // 12/28 00時 UTC クラウド（持ち主 k02・K1497「易しい段を続けない」）：act bot --mobile 九本続けて倒れ0・三本とも『ちょっと簡単すぎるかも』。
      //   受けた傷は足軽・鉄砲・弓で千五百を超すのに、命四割を切ると全組の刃が一割二分になり倒れる所まで行かない。一割二分→二割に（三割より下の和らげは残す・数・強さ・味方への刃は同じ・?k1228ez=0 で前）
      g.dmgMultPlayer = Math.min(P.hp < P.maxHp * 0.4 ? (K1228EZ_OFF ? 0.12 : 0.2) : 0.3, g.dmgMult ?? 1, g._wsPrev ?? 1);
    } else if (g._wsSet) { g._wsSet = false; g.dmgMultPlayer = g._wsPrev; g._wsPrev = undefined; }
  }
}
function huntPlayer(rt, F, dt) {
  // 11/21 20:45 UTC クラウド（持ち主 k02）：act bot 109秒で倒れた（鉄砲35で命65＝六割半ちょうどのまま、向けた組の刃0.9の一撃50で満タンから一秒で倒れた）。
  //   放すのを命七割未満に上げ、七割を切ったら半秒の間を待たずすぐ放す
  const P0 = rt.player?.u;
  if (F._hunter && P0 && P0.hp < P0.maxHp * 0.7) F._huntT = 0;
  // 11/22 クラウド（持ち主 k02・K582 携帯 act bot 0252）：北岸の旗本（侍十二）を本人へ向けた時、命八割台で一太刀四十余り（刃0.9）を二秒に二つ受け、
  //   七割で放す前に命三割半まで落ちて104秒で倒れた（0243 も北岸の備の一太刀60で倒れた）。命が八割半を切ったら、向けた組の刃を0.55に下げる（七割で放すのは同じ）
  if (F._hunter && P0 && P0.hp < P0.maxHp * 0.85 && F._hunter.dmgMultPlayer > 0.55) F._hunter.dmgMultPlayer = 0.55;
  // 12/26 15:50 UTC クラウド（持ち主 k02・act bot --mobile 1344 の〔失〕）：段2 の柵の口 (-96,-60) で、満の命から同じ刻に北岸の鉄砲組の弾35と
  //   本人へ向けた北岸の備 東 一 の足軽の構え崩しの一撃50（刃0.9）を受けて倒れた。段2 で北岸の鉄砲組が本人の四十m 内に立つ間は、向けた組の刃を0.55に留める
  //   （弾と刃が重なっても一刻で倒れない。数・強さ・鉄砲・味方への刃は変えない・?k1226gn=0 で前）
  if (F._hunter && P0 && F._hunter.dmgMultPlayer > 0.55 && k02GunNear(rt, F, P0, F.dp?.on ? F.dp.i : -1)) F._hunter.dmgMultPlayer = 0.55;
  if ((F._huntT = (F._huntT || 0) - dt) > 0) return;
  F._huntT = 0.5;
  const P = rt.player?.u, di = F.dp?.on ? F.dp.i : -1;
  // 11/18 09:50 UTC クラウド（持ち主 k02・act bot「8分で7人」）：十本の段の流れで、北岸の段（段②・八十〜百七十秒）の討ち取りが0〜5（多くは0〜2）。
  //   描かずの足跡で、本人は柵の口の二十〜三十歩手前で味方四十人余りの後ろに六十秒つかえ、前の敵は十二歩内に0〜5人。
  //   北岸でも本人が柵の口の四十歩の内に来たら、一組を本人へ向ける（数と強さは変えない）
  // 続きの段は段番号を一から使い直す。北岸・米野・砦の追手を誤って重ねない。
  const on = F.k652m !== 'on' && P?.alive && (di === 4 || di === 6 || (di === 2 && northHunt(rt, P))) && P.hp >= P.maxHp * 0.7;
  const c = F._huntC || (F._huntC = { x: 0, y: 0, z: 0 });
  const ok = (g) => {
    if (!on || g.routed || !g.count || g === F.northGun || g.name === '米野の鉄砲組' || g._k02Duel || g.order === 'retreat') return false;
    g.center(c); c.y = rt.world.heightAt(c.x, c.z);
    return Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 20 && !rt.army.wallBetween(c, g.team, P.pos);
  };
  let cur = F._hunter;
  if (cur && (cur.focus !== P || !ok(cur))) {
    if (cur.focus === P) { cur.focus = null; for (const u of cur.units) if (u.target === P) { u.target = null; u.aiT = 0; } }
    cur.dmgMultPlayer = cur._k02dmp;
    if (cur._k02ord && cur.order === 'attack' && !cur.routed) cur.order = cur._k02ord;
    cur._k02ord = null;
    cur = F._hunter = null;
  }
  if (cur || !on) return;
  // 11/18 02:40 UTC クラウド（持ち主 k02）：act bot 453秒で討ち取り21・受けた傷0「簡単すぎる」。戦の刃（dmg 0.3）のままでは本人へ向けた組も
  //   かすり傷だけだった。本人へ向けた一組だけ、本人に当たる刃を0.9に（命が六割半を切れば放すので倒れ続けない。ほかの組と味方への刃は変えない）
  // 02:55 UTC：act bot「もっと強い奴と斬り合いたい」。二十歩内の組のうち、侍の多い組を先に本人へ向ける（足軽の組は侍の組が無い時だけ）
  let best = null, bs = -1;
  for (const g of rt.army.groups) if (g.team === 1 && !g.focus && !g.isPlayerSquad && ok(g)) {
    const sc = g.units.reduce((n, u) => n + (u.alive && u.type === 'samurai' ? 3 : u.alive && u.type !== 'gun' ? 1 : 0), 0);
    if (sc > bs) { bs = sc; best = g; }
  }
  // 11/18 03:40 UTC クラウド：描かずの数えで、本人を的にした hold の組は間合いまで寄らず一戦で2回しか打たなかった。向けている間だけ attack で詰める（放す時に元へ）
  if (best) { best.focus = P; best._k02dmp = best.dmgMultPlayer; best.dmgMultPlayer = k02GunNear(rt, F, P, di) ? 0.55 : 0.9; if (best.order === 'hold') { best._k02ord = 'hold'; best.order = 'attack'; } F._hunter = best; }
}

// 11/18 08:55 UTC クラウド（持ち主 k02）：act bot「十七・十八人を無傷で討った」。刀と槍の打ち込みは act bot の構えで全部受けられ（突き54/当たり54・受けた傷0）、
//   米野の鉄砲組は村の前で東を向くのに弾は味方の隊へ行っていた。米野の段（段③）の間、本人が五十五歩内なら米野の鉄砲組の的を本人にする
//   （道明寺の後藤の鉄砲組と同じ形）。数・強さは変えない。本人の命が六割を切ったら・組が崩れたら・米野が崩れたら放す
function huntGun(rt, F) {
  const P = rt.player?.u, D = F.dp;
  if (!D?.on || D.i < 4) return;
  const gun = F._k02gun === false ? null : F._k02gun || (F._k02gun = rt.army.groups.find((x) => x.team === 1 && x.name === '米野の鉄砲組') || null);
  if (!gun) return;
  // 米野では鉄砲組を近接の追い手にも選ぶと、本人への弾まで強まり連続して倒れる。
  // 命が減れば本人への弾だけ和らげ、味方への射撃と持ち場はそのままにする。
  // 12/05 クラウド k02 持ち主（act bot --mobile --render 190秒で倒れた：命92で村の前の斬り合いに囲まれた本人へ、十歩先の鉄砲組の弾35→足軽16→弾16→侍20）。
  //   囲まれて斬り合う間は、本人に当たる弾を五割に（鉄砲組の数・持ち場・味方への弾は変えない。囲みを抜ければ元の弾）
  gun._k02pScale = !P?.alive ? 1 : P.hp < P.maxHp * 0.4 ? 0.15 : P.hp < P.maxHp * 0.7 ? 0.4 : P.mobbed ? 0.5 : 1;
  gun.dmgMultPlayer = (gun.dmgMult ?? 1) * gun._k02pScale;
  gun.gunCapPlayer = gun._k02pScale < 1 ? gun._k02pScale : undefined;   // 12/05 18:55 胴・頭の一発三割五分の止めに隠れず和らぐように（player_hurt takeBullet）
  let want = false;
  if (P?.alive && D.i === 4 && !F.yonenoBroke && P.hp >= P.maxHp * 0.6 && !gun.routed && gun.count && (!gun.focus || gun.focus === P)) {
    const c = F._huntC || (F._huntC = { x: 0, y: 0, z: 0 });
    // 11/19 03:15 UTC クラウド（持ち主 k02）：act bot の足跡で、鉄砲組が五十五歩先の本人を的にして村の前の持ち場（x −126）から東へ六十歩出て、
    //   村の東（x −75〜−89）で味方に削られ、本人もそこで七十秒とどまった（段③が百五十〜二百秒）。本人が村の芯の四十五歩内に来てから的にする（持ち場から撃つ）
    gun.center(c); want = Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 55 && Math.hypot(P.pos.x - YONENO.x, P.pos.z - YONENO.z) < 45;
  }
  if (want && gun.focus !== P) gun.focus = P;
  else if (!want && gun.focus === P) { gun.focus = null; for (const v of gun.units) if (v.target === P) { v.target = null; v.aiT = 0; } }
  if (D.i > 4 && gun.focus !== P) F._k02gun = false;   // 米野を過ぎたら探し直さない
}

// 12/05 11:40 UTC クラウド k02 持ち主（act bot --mobile 106秒で倒れた★★：段②の柵の口で、命100の本人へ木造の後備の弾35→北岸の鉄砲組の弓→
//   柵の際で北岸の旗本の弾25→囲まれて侍20）。段②の間、北岸の三つの組の本人への弾だけを命と囲みで和らげる（刃・数・持ち場・味方への弾は変えない。
//   命が満ちて囲まれていない間は元の弾のまま＝渡る間の撃たれる緊張は残す）
function northGunSoft(rt, F) {
  const P = rt.player?.u, on = F.dp?.on && F.dp.i === 2 && F.k652m !== 'on';
  const s = !on || !P?.alive ? null : P.hp < P.maxHp * 0.4 ? 0.25 : P.hp < P.maxHp * 0.7 || P.mobbed ? 0.5 : null;
  for (const g of [F.northGun, F.northRear, F.northGuard]) if (g) { if (s == null) { delete g.gunMultPlayer; delete g.gunCapPlayer; } else g.gunMultPlayer = g.gunCapPlayer = s; }
}

// 11/18 03:50 UTC クラウド（持ち主 k02）：描かずの数えで、本人へ向けた組の兵が間合いの内にいるコマの四割が「本人の方を向いていない」
//   （本人が回り込むと向き直りが追いつかず、振り始めの条件＝向きの差0.6に入らない）。一戦で本人を打った刃は0回だった。
//   本人へ向けた組の兵だけ、間合いの内では本人へ素早く向き直る（毎秒七ラジアンまで・振りかぶりの最中とよろめきの間は変えない）
function huntFace(rt, F, dt) {
  const g = F._hunter, P = rt.player?.u;
  if (!g || !P?.alive || g.focus !== P) return;
  for (const u of g.units) {
    if (!u.alive || u.target !== P || u.atk || u.swing || u.stagger > 0 || u.fleeing || u.downed) continue;
    const dx = P.pos.x - u.pos.x, dz = P.pos.z - u.pos.z;
    if (dx * dx + dz * dz > ((u.reach || 2.6) + 1.2) ** 2) continue;
    let d = Math.atan2(dx, dz) - u.heading;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    const cap = 7 * dt;
    u.heading += Math.max(-cap, Math.min(cap, d));
  }
}

// 11/18 05:45 UTC クラウド（持ち主 k02・act bot「無傷で二十一人」）：描かずの数えで、段④⑥の本人の三歩内の敵の四分の三が味方を的にしていた
//   （本人は味方と斬り合う敵の脇を突くだけ＝打ち返されない）。本人の三歩内で味方を的にしている敵は、近い二人まで本人へ向き直る（脇を突かれた者が振り向く）。
//   命が六割半を切ったら止める。鉄砲・弓と一騎打ちの組は除く。敵の数・刃の強さは変えない
function huntTurn(rt, F, dt) {
  if ((F._turnT = (F._turnT || 0) - dt) > 0) return;
  F._turnT = 0.4;
  const P = rt.player?.u, di = F.dp?.on ? F.dp.i : -1;
  if (F.k652m === 'on' || !P?.alive || (di !== 4 && di !== 6 && !(di === 2 && northHunt(rt, P))) || P.hp < P.maxHp * 0.65) return;
  let a = null, ad = 9, b = null, bd = 9;
  for (const u of rt.army.units) {
    if (!u.alive || u.team === P.team || u.isStruct || u.fleeing || u.downed || u.dying || u.atk || u.type === 'gun' || u.type === 'bow' || u.mounted) continue;
    if (u.target === P || !u.target || !u.target.alive || u.target.team !== P.team || u.group?._k02Duel || u.group?.routed) continue;
    const d = (u.pos.x - P.pos.x) ** 2 + (u.pos.z - P.pos.z) ** 2;
    if (d >= 9) continue;
    if (d < ad) { b = a; bd = ad; a = u; ad = d; } else if (d < bd) { b = u; bd = d; }
  }
  for (const u of [a, b]) if (u && !rt.army.wallBetween(u.pos, u.team, P.pos, false)) { u.target = P; u.aiT = 0; }
}

// 戦線を離れた負傷兵や狙えない兵を、柵の口で戦う相手に数えない。
// 11/19 04:20 UTC クラウド kaito2（act bot の足跡：段③の初め五十秒、本人が柵の口 (-64,-64) から東の (-15,-102) へさまよった＝木造と一緒に退く下知の出た
//   北岸の新手（組は退くが兵の逃げ札は立たない）を追っていた）。退く組・崩れた組の兵は的にしない（素直な遊び手は印の米野へ向かう）
const fightingFoe = (o) => !o.fleeing && !o.invuln && !o.noTarget && !o.woundOut && !o.rearWound && !o.downed && !o.dying && !(o.group && (o.group.order === 'retreat' || o.group.routed));
// 11/22 11:50 UTC クラウド（持ち主 k02・K582）：北岸の柵（solid の飾りの当たり）は army.wallBetween に入らず、柵越しの敵を斬れると数えていた
//   （act bot 1本：151秒 柵の東の南 (-41,-47) で柵の内 (-37,-64) の敵へ押し続け★★「前へ進めない」）→柵の二つの線を跨ぐ敵は斬れないと見る
const K02_PALS = [[NORTH.x - 40, NORTH.z - 10, NORTH.x - 7, NORTH.z - 10], [NORTH.x + 7, NORTH.z - 10, NORTH.x + 34, NORTH.z - 10]];
const crossPal = (a, c) => K02_PALS.some(([x0, z, x1]) => (a.z - z) * (c.z - z) < 0 && (() => { const x = a.x + (c.x - a.x) * (z - a.z) / (c.z - a.z); return x > x0 - 0.3 && x < x1 + 0.3; })());
const reachableFoe = (b, u, o) => fightingFoe(o) && !crossPal(u.pos, o.pos) && !b.army.wallBetween(u.pos, u.team, o.pos, false);
// 12/19 16:10 UTC クラウド（持ち主 k02・act bot --mobile 描かずの足跡 1548：米野の段の初め 137〜197秒、本人が柵の口の南 (-93,-64〜-74) に
//   二十五m 内の敵二十七がいても六十秒 討0・速0）→ 共通の頭（depthBot）の的選びが北岸の柵（飾りの当たり・wallBetween に入らない）越しの敵を選び、
//   柵へ押し続けていた。共通の頭にも柵を跨ぐ敵は選ばせない（河田の頭の reachableFoe と同じ）。?k1219fp=0 で前
const K1219GR_OFF = typeof location !== 'undefined' && /[?&]k1219gr=0\b/.test(location.search);
const K1219FP_OFF = typeof location !== 'undefined' && /[?&]k1219fp=0\b/.test(location.search);
// 12/26 23:55 UTC クラウド（持ち主 k02・12/26 03:00 の【未・次の手】act bot --mobile 0227 の〔失〕）：続きの段（旗奉行・竹藪）で本人が砦の南東の角の外 (-114,-282) に
//   速一〜二のまま八十秒立ち討0で刻切れ。砦の柵も北岸の柵と同じ飾りの当たりで wallBetween に入らず、共通の頭（depthBot）が柵越しの砦の内外の敵を十四m 内の的に選び、
//   柵の角へ押し続けた形（12/19 の crossPal と同じ根）→ 続きの段の間は、砦の柵を跨ぐ敵（本人と敵の片方だけが砦の内・両方外でも線が囲いを横切る）は的に選ばない（bot の頭だけ・?k1226fc=0 で前）
const K1226FC_OFF = typeof location !== 'undefined' && /[?&]k1226fc=0\b/.test(location.search);
const k02FortSplit = (a, c) => !(inFort(a) && inFort(c)) && k02CrossFort(a, c);
const k02FoeAllowed = (o) => fightingFoe(o) && (K1219FP_OFF || !(k02Live?.player?.u && crossPal(k02Live.player.u.pos, o.pos))) &&
  (K1226FC_OFF || k02Live?.flags?.k652m !== 'on' || !k02Live?.player?.u || !k02FortSplit(k02Live.player.u.pos, o.pos));
// 柵の口を抜ける手は段②と、柵の南に残ったまま始まる段③（米野へ）で使う（11/18 クラウド：段③の初めに柵の前で百五十秒止まった）
// 11/19 04:25 UTC クラウド kaito2（act bot の足跡：段③で本人が柵の南を西の端 (-100,-47) 近くまで回ったのに、柵の口の手が「柵の南」と見て口 (-60) へ引き戻し、
//   さらに東 (-6,-51) まで六十秒離れた）→段③は柵の西半分（x −84 より西）では口へ戻さず、柵の西の端を回って米野へ
const gateStep = (F, u) => F.dp.i === 2 || (F.dp.i === 4 && !(u && u.pos.x < NORTH.x - 24));   // K834：柵の西半分（NORTH からの間合い）
// 11/18 クラウド：段の間も戦の頭を通す（無いと playbot が depthBot だけを呼び、渡河・柵の口・砦の木戸の手が一度も効かず、
//   砦の段で木戸の南三十歩に味方と詰まって七百秒回った）
k02_kawada.botBrainDepth = true;
// 11/18 15:50 UTC クラウド（持ち主 k02）：act bot の足跡で、砦の段に木戸の南十〜二十歩で鉄砲の避け足（cover）が本人を横・南へ百七十秒揺らし、
//   木戸へ入れず（最も近くて14〜18m）、その間に味方だけで砦の守りが崩れて本人の討ち取り0の回が出た。
//   素直な遊び手のように、木戸の四十五歩内で命が五割ある間は避け足より木戸への道順を先にする（人の遊びは変えない）
let k02Live = null;
const K1224NC_OFF = typeof location !== 'undefined' && /[?&]k1224nc=0\b/.test(location.search);
const k02FortPush = () => {
  const rt = k02Live, u = rt?.player?.u, D = rt?.flags?.dp;
  if (!rt || rt.def !== k02_kawada || rt.over || !u || !u.alive || !D?.on || rt.flags.dpBack || u.hp <= u.maxHp * 0.5) return false;
  // 12/24 03:30 UTC クラウド（持ち主 k02・02:09 の【未・次の手】①旗奉行の段の〔失〕・act bot --mobile 0308-2 の足跡）：続きの段（k652m）の町口の鉄砲組・竹藪の段の
  //   七十秒、本人が砦の東 (-114,-311) で命百のまま立ち続け、段の敵（四十六〜五十八m 先）へ寄らず討0（共通の鉄砲の避け足 cover が戦の頭より先に回り、
  //   射手の陰へ駆けては止まって気力だけ尽きた・0218 の (-76,-315) の〔失〕も同じ形）→ 続きの段の間は命が半分より多ければ避けより寄せを先に（bot の頭だけ・敵の数と強さは同じ・?k1224nc=0 で前）
  if (!K1224NC_OFF && rt.flags.k652m === 'on') return true;
  // 11/19 03:55 UTC クラウド kaito2（act bot の足跡：段③の終わり五十秒、本人が百々の旗本の二十歩手前 (-117,-68) から南の (-124,-91) へ
  //   横歩きし続け、旗本へ寄らず討ち取り0。旗本の鉄砲に狙われるたび避け足が横へ出していた）→米野が崩れるまで、村の四十五歩内でも同じく寄せを先に
  if (D.i === 4) return !rt.flags.yonenoBroke && Math.hypot(u.pos.x - YONENO.x, u.pos.z - YONENO.z) < 45;
  // 11/19 04:20 UTC クラウド kaito2（act bot の足跡：段②で中洲 (-56,4) の気力91が北の筋を渡る二十秒で17〜19に尽き（突けるのは18から）、
  //   柵の前で鉄砲組十八人が十四歩内にいても「庇」「避」で退き、段②の本人の討ち取り0が三本とも）→北岸が崩れるまで北の筋から柵の口の間も寄せを先に
  if (D.i === 2) return !rt.flags.northBroke && u.pos.z < ISLE.z - 6 && u.pos.z > GUARD.z - 10;
  return D.i === 6 && !inFort(u.pos) && Math.hypot(u.pos.x - FORT_GATE.x, u.pos.z - FORT_GATE.z) < 45;
};
Object.defineProperty(k02_kawada, 'botDefendsFort', { configurable: true, get: k02FortPush });
k02_kawada.botNoCover = () => k02FortPush();
const K1224GW_OFF = /[?&]k1224gw=0\b/.test(globalThis.location?.search || '');
const K1225GM_OFF = /[?&]k1225gm=0\b/.test(globalThis.location?.search || '');
const K1226GZ_OFF = /[?&]k1226gz=0\b/.test(globalThis.location?.search || '');
const K02_FORT_WAY = [{ x: -118 * WD, z: -80 * WD }, { x: -112 * WD, z: -112 * WD }, { x: -104 * WD, z: -146 * WD }];
k02_kawada.botBrain = (b, inp, { goTo }) => {
  const p = b.player, u = p.u, F = b.flags;
  b._k02bt = b.t;   // 足跡（POSLOG_X）で戦の頭が呼ばれているかを見る
  inp.quickCmd = null;
  if (!u.alive || F.ending) return;
  // 12/19 04:00 UTC クラウド（持ち主 k02）：続きの段は砦の北の外で立つ（下の placeAt）。砦の内の本人から的へ柵を跨ぐ間は、柵の口（北の搦手・南の木戸）を回る
  if (!K1219NP_OFF && F.k652m === 'on' && F.dp?.on) {
    inp.quickCmd = null;
    const C = F.dp.cur, tg = C && (C.goal || C.at);
    const S0 = SHINKANO, inW = Math.abs(u.pos.x - S0.x) < 20 && u.pos.z > S0.z - 14 && u.pos.z < S0.z + 10;
    // 12/19 09:00 UTC クラウド（持ち主 k02・act bot --mobile 0845・0849 の二本が〔失〕）：本人が砦の南西の柵の角の外 (-157,-281) に四十秒余り立ったまま、
    //   北の段の場所（砦の北の外）へ柵を跨いでまっすぐ向かい角に当たって討0で刻切れ → 砦の外の辺り（柵の外三十四歩内）からも柵を跨ぐ時は、柵の外の角を回る（味方と同じ kawadaWay）。?k1219nw=0 で前
    const outW = !K1219NW_OFF && !inW && Math.abs(u.pos.x - S0.x) < 34 && u.pos.z > S0.z - 28 && u.pos.z < S0.z + 24;
    if (tg && (inW || outW) && k02CrossFort(u.pos, tg)) {
      const w = kawadaWay(b.army, u, { x: tg.x, z: tg.z });
      if (w && Math.hypot(w.x - tg.x, w.z - tg.z) > 0.5) { inp.k.delete('KeyW'); inp.leftPressed = !!b.army.nearestEnemy(u, 3, (o) => !o.fleeing && !o.noTarget && !o.isStruct); inp.runHeld = p.sta > p.maxSta * 0.3; goTo(p, inp, w.x, w.z, 1.2, true); return; }
    }
    // 12/24 23:58 UTC クラウド（持ち主 k02・act bot --mobile 2340 の〔失〕502秒）：続きの段『川手の町口の鉄砲組を討て』の八十秒、本人は段の場所 (-134,-318) に
    //   命百・速0 で立ち、二十五m 内に段の敵が無いまま刻切れ → 段の敵が二十五m 内にいない間は、段の組の一番近い兵へ駆けて寄る（bot の頭だけ・敵の数と強さは同じ・?k1224mg=0 で前）
    if (!/[?&]k1224mg=0\b/.test(globalThis.location?.search || '') && C?.groups && !b.army.nearestEnemy(u, 25, (o) => !o.fleeing && !o.noTarget && !o.isStruct && (K1226FC_OFF || !k02FortSplit(u.pos, o.pos)))) {   // 12/26 k1226fc：砦の柵越しの敵は「近い」に数えず、段の組へ柵の角を回って寄る
      let best = null, bd = Infinity;
      for (const g of C.groups) for (const o of (g?.units || [])) { if (!o.alive || o.fleeing || o.noTarget) continue; const d = (o.pos.x - u.pos.x) ** 2 + (o.pos.z - u.pos.z) ** 2; if (d < bd) { bd = d; best = o; } }
      if (best) { inp.k.delete('KeyW'); inp.leftPressed = false; inp.runHeld = p.sta > p.maxSta * 0.4; const w = kawadaWay(b.army, u, { x: best.pos.x, z: best.pos.z }) || best.pos; goTo(p, inp, w.x, w.z, 3, true); return; }
    }
    depthBot(b, inp, goTo);
    return;
  }
  // 12/12 05:20 UTC クラウド k02 持ち主（act bot POSLOG：終の逆寄せの波が北 (-109,-352) に立っても、本人は砦 (-113,-292) から南の木曽川 (-101,117) まで
  //   四百m 走り去り、波が百〜二百m 後ろを追うだけで討ち0）→ 逆寄せの間は河田の道順を回さず、既定の頭（ピン＝波の一番近い兵へ寄って斬る）に譲る（bot の頭だけ）
  // 12/12 07:45 UTC 同じ持ち主（act bot --mobile 3本の逆寄せ＝討 0/0/6・POSLOG：波が本人の八十〜百三十m 先に立つ間、既定の頭は四十m 内に敵が無く
  //   ピンも無いので、本人が砦の北 (-131,-246) から南の (-104,-99) へ二百五十秒さまよい、波は味方に削られるだけ）
  //   → 波が四十m より遠い間は、波の一番近い兵へ駆けて寄る（素直な遊び手は「取って返す新手」の見える方へ向かう。bot の頭だけ・?k1212wb=0 で前）
  if (b._k780j && !b._k780j.done && (b._k780j.wave || b._k780j.gap != null)) {
    const wg = b._k780j.wave?.g;
    // 12/19 20:50 UTC クラウド（持ち主 k02・act bot --mobile 2038：逆寄せ三波とも波は本人の三十二〜五十七m 先に立ったまま討0・本人は最後に八十六m へ離れた）：
    //   波の外の敵（崩れ残り）が四十m 内に一人でもいると既定の頭へ譲り、波へ寄らなかった → 波の一番近い兵が八m より遠く、六m 内に敵がいない間は波へ寄る（?k1219wa=0 で前）
    const wa = !/[?&]k1219wa=0\b/.test(globalThis.location?.search || '');
    // 12/19 22:30 UTC 同じ持ち主（act bot --mobile 2216 の POSLOG 774〜796秒）：倒れかけ・手当てに下がる波の兵（noTarget・downed・woundOut）を一番近い的に選び、
    //   本人がその六m 手前に二十秒余り立って突かなかった → 斬れない兵は的に選ばない（?k1219wt2=0 で前）
    const K1219WN_OFF2 = /[?&]k1219wt2=0\b/.test(globalThis.location?.search || '');
    const foeIn = (r) => b.army.nearestEnemy(u, r, (o) => !o.fleeing && !o.noTarget && !o.isStruct);
    // 12/20 01:40 UTC 同じ持ち主（act bot --mobile 0116：逆寄せの波が本人の二m に十五人いて十五秒 討0）：六m 内の敵を数える時に波の兵自身も入っていたので、
    //   波が六m 内へ来ると上の「詰めて突く」が外れ、既定の頭（受けの形）へ譲っていた → 六m 内の敵が波の兵だけなら波の頭のまま（波の外の敵が六m 内にいる時は前の通り譲る・?k1220wn=0 で前）
    const K1220WN = !/[?&]k1220wn=0\b/.test(globalThis.location?.search || '');
    const near6 = wa ? (K1220WN ? b.army.nearestEnemy(u, 6, (o) => !o.fleeing && !o.noTarget && !o.isStruct && o.group !== wg) : foeIn(6)) : null;
    if (wg && !K1212WB_OFF && (wa ? !near6 : !foeIn(40))) {
      let best = null, bd = Infinity;
      for (const o of wg.units) { if (!o.alive || o.fleeing || (!K1219WN_OFF2 && (o.noTarget || o.downed || o.woundOut))) continue; const d = (o.pos.x - u.pos.x) ** 2 + (o.pos.z - u.pos.z) ** 2; if (d < bd) { bd = d; best = o; } }
      // 12/19 21:10 UTC 同じ持ち主（入りの三本で波が本人の三〜十二m へ来ても逆寄せの討 2〜4）：波の兵が八m 内で命が五割より多い間は、道明寺（dmWaveBot）と同じく
      //   一番近い波の兵を向き、太刀は一・五m・槍は二・四m まで詰め、届けば隙を待たずに突く（bot の頭だけ・?k1219wf=0 で前）
      if (best && wa && bd <= 64 && u.hp > u.maxHp * 0.5 && !/[?&]k1219wf=0\b/.test(globalThis.location?.search || '')) {
        const d = Math.sqrt(bd), stopR = p.weapon === 'sword' ? 1.5 : 2.4;
        // 12/19 22:35 UTC 同じ持ち主（act bot --mobile 2221 の POSLOG 593〜686秒）：波の兵が本人の四〜六m を西へ歩き続け、本人は歩きで追うので詰まらず九十秒に討1 → 届く間合いより一歩余り遠い間は駆けて詰める（気力四割より上・?k1219wr=0 で前）
        inp.k.delete('KeyW'); inp.guardHold = false; inp.runHeld = !/[?&]k1219wr=0\b/.test(globalThis.location?.search || '') && d > stopR + 1.2 && p.sta > p.maxSta * 0.4;
        p.yaw = Math.atan2(best.pos.x - u.pos.x, best.pos.z - u.pos.z);
        if (d > stopR) goTo(p, inp, best.pos.x, best.pos.z, stopR);
        inp.leftPressed = d < (p.weapon === 'sword' ? 1.9 : 2.8) && p.cd <= 0 && !p.pending && p.sta > p.maxSta * 0.35;
        return;
      }
      if (best && (!wa || bd > 64)) { inp.k.delete('KeyW'); inp.leftPressed = false; inp.runHeld = p.sta > p.maxSta * 0.4; const w = kawadaWay(b.army, u, { x: best.pos.x, z: best.pos.z }) || best.pos; goTo(p, inp, w.x, w.z, 3); return; }   // 砦を跨ぐ時は柵の外の角・木戸を回る（味方と同じ道）
    }
    return false;
  }
  // 手当てのために下がっている間は、木戸や柵の口へ引き戻さない。
  // 安全な味方の後ろまで退き、手当てと気力の回復を済ませてから進む。
  if (F.dp && F.dp.on && F.dpBack) { depthBot(b, inp, goTo); return; }
  // 退避の後退・横移動・構えは入力に残る。専用の渡河・木戸の道順でも解除し、
  // 前進との同時押しで柵の前に止まり続けないようにする。
  inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.k.delete('KeyE');
  inp.guardHold = false; inp.chargeHold = false;
  // 11/9 徳川C（見回り）：①で浅瀬の西の深みへ寄り、南の筋を渡れず十八分止まった（bot 中学生：x −87 で止まる）。浅瀬の真ん中の筋を北へ上る
  if (F.dp && F.dp.on && F.dp.i === 0 && u.pos.z > ISLE.z + 6 && Math.abs(u.pos.x - FORDS[0].x) > 6) {
    inp.runHeld = true; inp.leftPressed = !!b.army.nearestEnemy(u, 4, (o) => reachableFoe(b, u, o));
    goTo(p, inp, FORDS[0].x, Math.min(u.pos.z - 6, START.z), 1.5, true);
    return;
  }
  // 11/18 クラウド k365-cloud-09（act bot 3回中1回：段2で中洲の東の端 (-44,5) から北の筋の深みへ真っすぐ入れず、千二百秒行き来して時切れ）：
  //   中洲から北の筋を渡る時も、先に浅瀬の筋（x=-60）へ横に寄ってから北へ上る
  //   元は池田照政の陣幕（中洲の東・南に口）の内に入り込み、西の幕に突っかかっていた。幕の内にいれば、先に南の口から出る
  {
    const jx = ISLE.x + 16, jz = ISLE.z + 0.5;
    // 11/19 クラウド k365-cloud-09（中学生 bot 3本に2本：米野・北の筋の段で百八十〜七百秒、本人が幕の内の隅に残り村へ行けず）：
    //   幕は十六×十へ広がったのに、ここは元の十一×七の内しか見ていなかった。幕の全体を見て、隅にいれば先に口の正面へ横に寄る
    if (F.dp && F.dp.on && Math.abs(u.pos.x - jx) < 8.5 && Math.abs(u.pos.z - jz) < 5.5) {
      inp.runHeld = false;
      if (Math.abs(u.pos.x - jx) > 3.5) goTo(p, inp, jx, u.pos.z, 0.8, true); else goTo(p, inp, jx, jz + 7, 0.8, true);
      return;
    }
  }
  if (F.dp && F.dp.on && F.dp.i >= 1 && F.dp.i <= 2 && u.pos.z > NORTH.z + 12 && u.pos.z < ISLE.z + 14 && Math.abs(u.pos.x - FORDS[0].x) > 6) {
    inp.runHeld = p.sta > p.maxSta * 0.5;   // 渡りで駆け続けて柵の前で気力が尽きない（11/19 04:20）
    inp.leftPressed = !!b.army.nearestEnemy(u, 4, (o) => reachableFoe(b, u, o));   // 11/21 注釈に飲まれて効いていなかった（渡りの間に斬らず島の縁で囲まれる）
    goTo(p, inp, FORDS[0].x, u.pos.z, 1.5, true);
    return;
  }
  // 11/19 クラウド k365-cloud-09（中学生 bot の足跡：段③で本人が柵の内の西 (-88,-49) から柵の南 (-108,-46) へ向けられ、柵 (x −100〜−67・z −48) に
  //   当たって押し戻され、米野の五十歩内へ入れず四百秒）。柵の内（北）にいる時は柵を越えず、柵の内を西の端の外へ抜ける
  // 12/25 05:50 UTC クラウド（持ち主 k02・act bot --mobile 0533 の足跡 148〜180秒）：米野の段に移った時、本人が柵の口の中 (-88〜-94,-71) に
  //   味方二人に挟まれ速0 のまま三十秒立った（口の線の一歩北なので上の柵の南の道にも、下の柵の内の道（x −102 より西）にも入らない）
  //   → 口の中（口の線から六m 北まで・口の東の端まで）も柵の内と同じく、内を西の端の外へ抜ける（?k1225gm=0 で前）
  const k02InMouth = !K1225GM_OFF && u.pos.x < NORTH.x + 9 && u.pos.z > GATE.z - 6;
  if (F.dp?.on && F.dp.i === 4 && (u.pos.x < NORTH.x - 6 || k02InMouth) && u.pos.x > NORTH.x - 45 && u.pos.z < GATE.z && u.pos.z > GUARD.z - 30 && !b.army.nearestEnemy(u, 5, (o) => reachableFoe(b, u, o))) {
    inp.leftPressed = false; inp.runHeld = p.sta > p.maxSta * 0.5;
    goTo(p, inp, NORTH.x - 48, Math.min(u.pos.z, GATE.z - 4), 1, true);
    return;
  }
  // 12/24 23:20 UTC クラウド（持ち主 k02・act bot --mobile 2205 の足跡 137〜179秒）：米野の段に移った時、本人が北岸の柵の口の南 (-101,-70) で
  //   口を塞ぐ味方の人垣（寄り二〜七人）に挟まれ速0 のまま四十秒立った（柵の口から北へ抜けて内を西へ回る道）
  //   → 柵の南にいる間は、口の正面（柵の西半分の東）からも口を抜けず、柵の南を西の端の外へ回る（下の道と同じ・米野へは道のりもほぼ同じ・?k1224gw=0 で前）
  if (F.dp?.on && F.dp.i === 4 && u.pos.x < NORTH.x - (K1224GW_OFF ? 24 : -8) && u.pos.x > NORTH.x - 45 && u.pos.z >= GATE.z && u.pos.z < NORTH.z + 12 && !b.army.nearestEnemy(u, 5, (o) => reachableFoe(b, u, o))) {
    inp.leftPressed = false; inp.runHeld = p.sta > p.maxSta * 0.5;
    // 12/26 04:50 UTC クラウド（持ち主 k02・十二本に一本の〔失〕：本人が柵の南 (-112,-49) に速1〜3 のまま九百秒）：この道の南の境（NORTH.z+12）の上で
    //   行き先の z を今の z のままにしていたので、一歩南へ押されると下の口への道（gateStep・口の北東へ）に替わり、西と北東を行き来して x が進まなかった
    //   描かずの足跡（0444）では柵のすぐ南 (-97,-67) から行き先 z −69 で西へ向かい、柵の東の端に当たって速0 のまま四十秒立った
    //   → 行き先の z を柵から五m・南の境から六m の内（GATE.z+5〜NORTH.z+6）に収め、柵にも境にも寄らずに西へ回る（?k1226gz=0 で前）
    goTo(p, inp, NORTH.x - 48, K1226GZ_OFF ? Math.max(u.pos.z, GATE.z + 2) : Math.min(Math.max(u.pos.z, GATE.z + 5), NORTH.z + 6), 1, true);
    return;
  }
  // 北岸の敵が先に退いても、段の中心（柵の手前）で止まらず柵の口を抜ける
  // 口から横へ外れた所で道へ戻すと、柵の内の折れ角へ斜めに進んで止まる。
  // 先に南へ離れ、柵の南側で口の正面へ回る。道への引き戻しは使わない。
  if (F.dp?.on && gateStep(F, u) && u.pos.z >= GATE.z && u.pos.z < NORTH.z + 12 && Math.abs(u.pos.x - GATE.x) > 6) {
    inp.leftPressed = !!b.army.nearestEnemy(u, 4, (o) => reachableFoe(b, u, o)); inp.runHeld = true;
    if (u.pos.z < NORTH.z + 2) goTo(p, inp, u.pos.x, NORTH.z + 3, 0.5, true);
    else goTo(p, inp, GATE.x, u.pos.z, 1, true);
    return;
  }
  // 柵越しの敵で足を止めず、口を通ってから斬り合う（通しで砦にも出た柵際の停止を避ける）。
  // 十秒ほとんど動かない時は、口の前の四歩内で実際に斬れる敵へ向く。
  // 柵越しの敵を選ぶと近接攻撃は壁で止まり、口へ進む処理にも戻れなくなる。
  const sp = F._k02sp || (F._k02sp = { x: u.pos.x, z: u.pos.z, t: b.t });
  if (Math.hypot(u.pos.x - sp.x, u.pos.z - sp.z) > 2) { sp.x = u.pos.x; sp.z = u.pos.z; sp.t = b.t; }
  if (F.dp && F.dp.on && gateStep(F, u) && u.pos.z >= GATE.z - 4 && b.t - sp.t > 10) {
    const e = b.army.nearestEnemy(u, 4, (o) => reachableFoe(b, u, o));
    if (e) { p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z); inp.leftPressed = true; if (Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) > 2) goTo(p, inp, e.pos.x, e.pos.z, 1.8); return; }
    // 口の中央を味方や狙えない兵が塞ぐ時は、同じ筋へ押し続けず、
    // 十四歩開いた口の内で左右へ回る。道の案内へ戻すと中央に引かれる。
    if (u.pos.z >= GATE.z && u.pos.z < NORTH.z + 12 && Math.abs(u.pos.x - GATE.x) < 6 && !(F.k02GateUntil > b.t)) {
      F.k02GateSide = F.k02GateSide === -1 ? 1 : -1;
      F.k02GateUntil = b.t + 8;
    }
  }
  if (F.dp?.on && gateStep(F, u) && u.pos.z >= GATE.z && F.k02GateUntil > b.t) {
    const x = GATE.x + F.k02GateSide * 4;
    inp.leftPressed = !!b.army.nearestEnemy(u, 4, (o) => reachableFoe(b, u, o)); inp.runHeld = true;
    // 先に横へ抜けてから北へ進む。柵の端から三歩の余裕を残す。
    goTo(p, inp, x, Math.abs(u.pos.x - x) > 1 ? u.pos.z : GUARD.z, 0.6, true);
    return;
  }
  if (F.dp && F.dp.on && gateStep(F, u) && u.pos.z >= GATE.z && !b.army.nearestEnemy(u, 5, (o) => reachableFoe(b, u, o))) {
    // 12/19 16:20 UTC クラウド（持ち主 k02・act bot --mobile 描かずの足跡 1555：段②で中洲 (-96,-18) から柵の口まで駆け通し、気力 87→9 で
    //   柵の前の敵五十の中へ着き、すぐ退いて（dpBack）二十五秒戦えず段②の討1）→ 柵の口の二十歩より遠い間は気力が五割ある時だけ駆ける（渡りの手と同じ）。?k1219gr=0 で前
    inp.leftPressed = false; inp.runHeld = K1219GR_OFF || u.pos.z < GATE.z + 20 || p.sta > p.maxSta * 0.5;
    goTo(p, inp, GATE.x, GUARD.z, 2);
    return;
  }
  // 砦の段：柵を回って南の木戸から入る（柵の東の外で止まっていた。11/6 夜の流し）
  if (F.dp && F.dp.on && F.dp.i === 6 && !inFort(u.pos)) {
    // 柵越しの敵が五歩以内でも、外に留まらず木戸へ回る。寄る敵には斬り返す
    // 12/12 08時 クラウド k02 持ち主（act bot 6本に1本 1080秒 時切れ：木戸の前 (-136,-277) で命100のまま四十秒余り突き続け、木戸へ入らない）：
    //   三〜五歩先で間合いを取り直す鉄砲・弓（d<6 で退く）へ空を突き続け、足が止まっていた → 斬り返すのは刃の届く二歩半の内だけ。外の敵は歩きながら木戸へ
    inp.leftPressed = !!b.army.nearestEnemy(u, 2.6, (o) => reachableFoe(b, u, o)); inp.runHeld = true;
    // 11/11 描かない流し二回：馬の本人だけが米野から砦へ駆け、味方の居ない木戸の内で三十余人に囲まれて倒れた。
    //   素直な遊び手のように、木戸の南の十二歩で味方の備が寄るのを待ってから入る（待つのは二十五秒まで）
    // 11/17 流し：手当てで北岸の柵の南へ退いた後、木戸へ真っすぐ向かい柵（x −100〜−67）に当たり続けて九百秒止まった。柵の口から北へ抜け直す
    if (u.pos.z > GATE.z - 3 && u.pos.z < NORTH.z + 30) {
      goTo(p, inp, GATE.x, Math.abs(u.pos.x - GATE.x) > 4 ? Math.max(u.pos.z, GATE.z + 3) : GATE.z - 8, 1, true);
      return;
    }
    // 11/18 04:00 UTC クラウド（持ち主 k02）：act bot 3回に1回、米野の南 (-137,-87) から木戸へ真っすぐ向かって家並みに当たり、千秒止まって時切れ
    //   （行き先は木戸の104m 手前のまま）。木戸の四十歩より北にいる間は、道の筋（米野の南→(-112,-112)→(-104,-146)）をたどる
    // 12/12 クラウド k02 持ち主：K834 で筋の終わり (-166,-234) が倍になったのに、この境は木戸の四十歩のままで、筋の終わりが境の北に残った
    //   （終わりに着くと止まり、八秒ごとに村の東へ六秒戻る輪・act bot --mobile 1080秒 時切れ・木戸へ63m）。境も倍にする
    if (u.pos.z > FORT_GATE.z + 40 * WD) {
      // 11/18 21:05 UTC クラウド kaito2（act bot 1260秒の時切れ・足跡：段④の始めに米野の家並みの内 (-135,-87) で速さ0のまま九百秒）：
      //   家並みの中から (-112,-112) へ真っすぐ向かうと家に当たり続ける。八秒動かなければ、六秒だけ村の東の道 (-118,-80) へ出てから筋へ戻る
      // 11/22 08:40 UTC クラウド k02 持ち主（K582・act bot --mobile 2本に1本：段④の 248秒から千秒、本人が (-117,-80) に立ったまま時切れ）：
      //   その場がこの抜け道の行き先そのもので、六秒の抜けが切れた次のコマにまた「八秒動かず」で入り直す輪だった。
      //   抜けを始めた時に止まりの時計を戻し（抜けの後の八秒は筋へ向かう）、行き先の四歩内にいる時は抜けを使わない
      if (b.t - sp.t > 8 && !(F.k02Unstick > b.t) && Math.hypot(u.pos.x - K02_FORT_WAY[0].x, u.pos.z - K02_FORT_WAY[0].z) > 4) { F.k02Unstick = b.t + 6; sp.t = b.t + 6; }
      if (F.k02Unstick > b.t) { inp.runHeld = true; goTo(p, inp, K02_FORT_WAY[0].x, K02_FORT_WAY[0].z, 1.5, true); return; }   // K834：村の東の道（倍の筋の頭）
      const wp = K02_FORT_WAY.find((w) => w.z < u.pos.z - 2) || K02_FORT_WAY[K02_FORT_WAY.length - 1];
      goTo(p, inp, wp.x, wp.z, 2);
      return;
    }
    const mates = [F.mine, F.nagayoshi, F.asano, F.hitotsu].reduce((n, g) => n + (g && g.count ? g.units.filter((m) => m.alive && Math.hypot(m.pos.x - FORT_GATE.x, m.pos.z - FORT_GATE.z) < 26).length : 0), 0);
    const atGate = u.pos.z > FORT_GATE.z - 1 && Math.hypot(u.pos.x - FORT_GATE.x, u.pos.z - FORT_GATE.z) < 40;
    if (atGate) F._k02fortWait ??= b.t;
    if (atGate && mates < 10 && b.t - F._k02fortWait < 25) {
      inp.runHeld = false;
      goTo(p, inp, FORT_GATE.x, FORT_GATE.z + 12, 2, true);
      return;
    }
    // 迂回中は道の線へ戻さない（柵の外から内側の道へ引かれると、柵に当たり続ける）
    // 北へ追った後は北の柵を横切らず、側面の外へ出てから南の木戸へ回る。
    const side = FORT_IN.x + (u.pos.x < FORT_IN.x ? -25 : 25);
    // 北の柵の境目と側面の柵ぎわでも、先に横へ離す。南へ直進すると柵に当たり続ける。
    const edge = Math.abs(u.pos.x - FORT_IN.x);
    // 達成判定より外でも柵の内にいる細い縁では、中へ寄る。外へ迂回すると側面の柵に当たり続ける。
    // 北柵と同じ位置から横へ回ると、搦手の口の端や柵に当たる。先に北へ四歩離してから側面へ回る。
    if (edge < 23 && u.pos.z <= SHINKANO.z - 14 && u.pos.z > SHINKANO.z - 18.5) goTo(p, inp, u.pos.x, SHINKANO.z - 19, 0.5, true);
    else if (edge < 20 && u.pos.z > SHINKANO.z - 14 && u.pos.z < SHINKANO.z + 10) goTo(p, inp, FORT_IN.x, FORT_IN.z, 1, true);
    else if ((u.pos.z <= SHINKANO.z - 12 || (edge >= 19.5 && u.pos.z < FORT_GATE.z - 1)) && edge < 23) goTo(p, inp, side, u.pos.z, 1, true);
    else if (Math.abs(u.pos.x - FORT_GATE.x) > 3 && u.pos.z < FORT_GATE.z - 1) goTo(p, inp, u.pos.x, FORT_GATE.z + 3, 2, true);
    else if (u.pos.z > FORT_GATE.z - 4 && Math.abs(u.pos.x - FORT_GATE.x) > 2) goTo(p, inp, FORT_GATE.x, FORT_GATE.z, 1.5, true);
    else goTo(p, inp, FORT_IN.x, FORT_IN.z, 3, true);
    return;
  }
  // 11/18 16:00 UTC クラウド（持ち主 k02）：act bot の足跡で、米野の段に近くの敵が尽きると、段の的（生き残りの組の真ん中）を追って
  //   北岸の柵の南を東へ百m余り（x −89→+37）九十秒さまよい、米野の印へ着けなかった（180秒で18〜26m）。
  //   素直な遊び手のように、十四歩内に斬れる敵が無く、的が米野から四十歩より遠い間は米野の印へ向かう
  if (F.dp && F.dp.on && F.dp.i === 4) {
    const g = F.dp.cur?.goal, e = b.army.nearestEnemy(u, 14, (o) => !o.fleeing && reachableFoe(b, u, o));
    if (!e && g && Math.hypot(g.x - YONENO.x, g.z - YONENO.z) > 40 && Math.hypot(u.pos.x - YONENO_GO.x, u.pos.z - YONENO_GO.z) > 8) {
      inp.runHeld = true; inp.leftPressed = false;
      goTo(p, inp, YONENO_GO.x, YONENO_GO.z, 4);
      return;
    }
  }
  if (F.dp && F.dp.on) { depthBot(b, inp, goTo); return; }
  inp.k.delete('KeyW');
  goTo(p, inp, START.x, START.z - 4, 3);
};

const dpAt = (k) => (rt) => (rt.flags.dp?.i ?? -1) >= k || (rt.flags.dp && !rt.flags.dp.on && rt.flags.begun);
// 11/18 16:05 UTC クラウド（持ち主 k02）：携帯の開戦の写真で右上の札が「小屋場島へ行」で切れ「く」が出なかった（地図と並ぶ狭い札で三行目が隠れる）→短く
STAGES.k02_kawada = [['小屋場島へ渡る'], ['北岸の柵の木造長政の旗本を追い払う', dpAt(2), [['木造長政を柵から退かせる', (rt) => !!rt.flags.gumasaDown]], false], ['米野村の百々綱家の隊を追い払う', dpAt(4), [['飯沼長資を討つ', (rt) => !!rt.flags.iinumaDown]], false], ['新加納の砦の殿を追い払う', dpAt(6)]];

export { k02_kawada };
export default k02_kawada;
// K652②（11/25 Sanae）：新加納の後の続きの段（閻魔堂の殿・岐阜の後詰）。tokugawa_more.js
import { moreSteps, MORE } from './tokugawa_more.js';
import { timeslipFieldK } from './timeslip_field.js';
import { villageK } from './props.js';
import { allyGroupK, enemyGroupK } from './bhelp.js';
// 続きの段も本人が戦えるよう、戦全体の経過時間で飛ばさない。
// 12/19 04:00 UTC クラウド（持ち主 k02・act bot --mobile の足跡 pos1219c：続きの段六つ〔閻魔堂の殿〜旗奉行〕の間 百八十秒 本人の討ち 0）：
//   段の場所が砦の内の本人の所で、敵（北＝岐阜の向き）は砦の北の柵の向こう三十〜四十m に立ち、柵を挟んで本人も敵も寄れず、外の味方が先に斬り尽くしていた。
//   秀信が退いたのは砦の北の岐阜の道なので、本人が砦の辺りで勝った時は、続きの段を北の搦手の口の外三十四歩の野で立てる（敵の出所はそこから北へ）。?k1219np=0 で前
const K1219NP_OFF = typeof location !== 'undefined' && /[?&]k1219np=0\b/.test(location.search);
if (!K1219NP_OFF) MORE.k02_kawada.placeAt = (rt) => {
  const p = rt.player?.u?.pos;
  return p && Math.hypot(p.x - SHINKANO.x, p.z - SHINKANO.z) < 50 ? { x: SHINKANO.x, z: SHINKANO.z - 24 } : null;
};
//   北へ出した段の敵の出所は、戦の縁（moveLim）の三十歩内へ戻す（縁の外に立てた岐阜の後詰が一人で止まり、段が刻切れで〔失〕になった・pos1219d）
if (!K1219NP_OFF) MORE.k02_kawada.clampFrom = (rt, q) => { const L = (rt.world?.def?.moveLim || 250 * WD) - 30; return { x: Math.max(-L, Math.min(L, q.x)), z: Math.max(-L, Math.min(L, q.z)) }; };
if (!K1219NP_OFF) k02_kawada.botOwnMore = true;
// 12/24 03:35 UTC クラウド（持ち主 k02・act bot --mobile 0321 の〔失〕732秒・旗奉行の段）：続きの段の出所は全段とも初めの段の場所（砦の北の外）から選ばれ、
//   本人が十段のうちに北東 (-100,-368) へ五十m 動いた後の旗奉行の鉄砲が本人の百六十m 先 (-29,-222) に立ち、七十五秒で寄り切れず六割崩せず〔失〕
//   → 段ごとにその段の始まりの本人の所から出所を選ぶ（砦の五十m 内なら前と同じ砦の北の外・数・強さ・寄せ方は同じ・?k1224fp=0 で前）
if (!K1219NP_OFF && !/[?&]k1224fp=0\b/.test(globalThis.location?.search || '')) { MORE.k02_kawada.followPlayer = true; MORE.k02_kawada.followAt = (rt, f) => (V1KW && /渡し場/.test(f?.obj || '') ? KAWATE : V1KW && /竹藪/.test(f?.obj || '') ? TSUJI : MORE.k02_kawada.placeAt(rt) || rt.player.u.pos); }
// 段の敵の来る向き（束ねた三段の順）：閻魔堂＝北・川手の町口＝西・辻＝北
if (V1KW && !/[?&]k1227mj=0\b/.test(globalThis.location?.search || '')) {
  MORE.k02_kawada.dirs = [Math.PI, -Math.PI / 2, Math.PI];
  // 初めの組は本人を追わず、その場所（渡し場・辻）で構えて待つ（追わせると本人の今の所へ来て、辻へ着く前に段が済んだ）。二の寄せからは前の通り本人へ寄せる
  for (const r of MORE.k02_kawada.rows) if (r.fight && /渡し場|竹藪/.test(r.fight.obj || '')) for (const q of r.fight.foes || []) q.hunt = false;
}
// 12/19 20:45 UTC クラウド（持ち主 k02・20:05 の［未］：本人の刃の届く所に波が来ても bot が斬りに入らない間がある）：
//   逆寄せの間、河田の頭は四十m 内に敵がいると既定の頭へ譲り、共通の act の癖（本人を狙う刃が十m 内にいれば受けるだけ）が突きを消していた。
//   道明寺二つ（k13KeepStrike・dmKeepStrike）と同じく、波の間で命が半分より多ければ突きを消させない（bot の頭だけ・波の数と強さは同じ・?k1219ks=0 で前）
k02_kawada.botKeepStrike = (b) => {
  if (/[?&]k1219ks=0\b/.test(globalThis.location?.search || '')) return false;
  const u = b.player?.u, J = b._k780j;
  return !!(u?.alive && u.hp > u.maxHp * 0.5 && J && !J.done && J.wave?.g);
};
// 12/27 01:50 UTC クラウド（持ち主 k02・K1497「易しい段を続けない」・act bot --mobile 描かず 0124 の続きの段六つが 20・28・23・33・29・47秒ごとに替わり、
//   『ちょっと簡単すぎるかも』）：六つを三つに束ねる（閻魔堂の殿＋岐阜の後詰・渡し場＋町口・竹藪＋旗奉行）。後の段の組は先の段の組が皆崩れた時か四十秒目に
//   二の寄せで来て、その後の寄せは四十秒ずらす（t07 岩石城・佐和山の束ねと同じ型）。敵の名・数・強さ・寄せ方は同じ、刻限は二つ分（上限百八十秒）。
//   紙 docs/specs/k02_join_1227.md・?k1227mj=0 で前
if (!/[?&]k1227mj=0\b/.test(globalThis.location?.search || '')) {
  const M = MORE.k02_kawada, R = M.rows, fi = R.map((r, i) => (r.fight ? i : -1)).filter((i) => i >= 0);
  if (fi.length === 6) {
    const T = 40;
    const join = (a, b, obj, objEn) => {
      const f = R[fi[a]].fight, g = R[fi[b]].fight;
      f.later = [...(f.later || []), { t: T, whenClear: true, say: g.say?.[0], foes: g.foes }, ...(g.later || []).map((w) => ({ ...w, t: T + w.t, whenClear: false }))];
      const L = Math.min(180, (f.limit || M.limit || 45) + (g.limit || M.limit || 45));
      f.limit = f.max = L; f.obj = obj; M.en.push([obj, objEn]);
    };
    join(0, 1, '閻魔堂の殿を払い、岐阜の城から出た新手を押し返せ', 'Drive off the Enmado rearguard and push back the fresh troops from Gifu Castle');
    join(2, 3, '渡し場の槍組を払い、川手の町口の鉄砲組を討て', 'Drive off the ferry spearmen and defeat the Kawate town-gate gunners');
    join(4, 5, '竹藪の伏兵を払い、岐阜への辻で秀信の旗奉行の備を討て', "Clear the bamboo ambush and defeat Hidenobu's banner officer at the crossroads to Gifu");
    for (const i of [fi[5], fi[3], fi[1]]) R.splice(i - 1, 2);   // 束ねた段とその前の休みを外す（後ろから）
  }
}
// 12/25 09:35 UTC クラウド（持ち主 k02・08:15 の【未・次の手】＝続きの段〔渡し場・町口〕が十秒余りで明ける）：act bot --mobile 描かず 0917・0923 の足跡で、
//   0917 は渡し場の槍組 10・鉄砲組 5、町口 10・8 の書いた人数で出たが、0923 は本物の兵の上限（units.js 150）で渡し場 3・1、町口 2・2、岐阜の後詰 0 に削られ、
//   段が四人ほどを崩すだけで十秒余りで明けていた（崩れでも本人の討ちの不足でもない）→ 続きの段の寄せは書いた人数まで上限の外で出す（共通の capKeep・一度きり。
//   数・強さ・寄せ方は表のまま・?k1225ck=0 で前）
if (!/[?&]k1225ck=0\b/.test(globalThis.location?.search || '')) for (const row of MORE.k02_kawada.rows) {
  const f = row.fight; if (!f) continue;
  for (const q of [...(f.foes || []), ...(f.later || []).flatMap((w) => w.foes || [])]) if (q && q.capKeep == null && q.list) q.capKeep = q.list.reduce((a, e) => a + (e.n ?? 1), 0);
}
// 12/25 クラウド（持ち主 k02・K1497「達成しやすくチェックマークが頻繁に現れると簡単すぎる」・act bot 1355 で〔済〕が一戦に十一）：続きの段（閻魔堂〜旗奉行）は勝っても〔済〕の印を出さず次の札へ替える。
//   終いの段と本筋の四段（小屋場島・旗本・飯沼・砦）の印は残す（段・数・刻は同じ・?k1225qw=0 で前）
MORE.k02_kawada.quietWin = true;
moreSteps(k02_kawada, MORE.k02_kawada);
// 12/19 22:15 UTC クラウド（持ち主 k02・act bot --mobile 2210 の POSLOG）：終の逆寄せで波（二十五人）が本人の一〜七m に着くと、命百のまま共通の避け足（survive の囲まれた・数で負ける）に入り、
//   七十秒余り『避』で波から駆け離れて気力が三まで落ち、その間 戦の頭が呼ばれず討2（751〜814秒）。道明寺（k13 botDuel）と同じく、逆寄せの間は命の下限（二割）があり倒れないので、
//   命が六割より多く八m 内に刃の敵が居れば、囲まれてもその場で受けて斬り合う（遊び手の側だけ・波の数と強さは同じ・?k1219dw=0 で前）
k02_kawada.botDuel = (b) => {
  if (/[?&]k1219dw=0\b/.test(globalThis.location?.search || '')) return null;
  const u = b.player?.u, J = b._k780j;
  if (!(J && !J.done && J.wave?.g) || !u?.alive || !(u.hpFloor > 0) || u.hp <= u.maxHp * 0.6) return null;
  return b.army.nearestEnemy(u, 8, (o) => !o.fleeing && !o.noTarget && !o.isStruct && o.type !== 'gun' && o.type !== 'bow') ? 'hard' : null;
};
// 12/20 01:45 UTC クラウド（持ち主 k02・act bot --mobile 0133 の POSLOG 642〜753秒）：終の逆寄せの波に弓・鉄砲が混じり、共通の避け足（playbot の cover・庇）が
//   射手と直角へ三歩ずつ駆けて逃げ続け、気力が一〜二十まで尽きて波へ寄れず、三波で討4（波は本人の十八〜六十m）。逆寄せの間は命の下限（二割）があり倒れないので、
//   命が半ばより多い間は避け足を使わず波へ寄って斬る（遊び手の側だけ・波の数と強さは同じ・?k1220wc=0 で前）
k02_kawada.botCoverBlocked = (b) => {
  if (/[?&]k1220wc=0\b/.test(globalThis.location?.search || '')) return false;
  const u = b.player?.u, J = b._k780j;
  return !!(J && !J.done && J.wave?.g && u?.alive && u.hp > u.maxHp * 0.5);
};
// 11/27 クラウド k365-cloud-09（K582）：続きの段の間は近い味方の三組を本人の脇に付ける（k652_escort.js）
// 12/19 19:25 UTC クラウド（持ち主 k02・act bot --mobile 1902 の 717秒★★『兵が戦場の外に出た』31回＝味方の足軽 (-150,-401)・縁は 400）：
//   終の逆寄せで本人が北の縁へ波を追うと、脇に付ける三組の寄せ先（本人の左右と後ろ）・追い討ちの行き先が縁の外になり、味方が縁を一歩越えていた
//   → 一秒ごとに味方の組の寄せ先・行き先を縁の六歩内へ収め、縁を越えた味方の兵は縁の内へ戻す（本人と敵は触らない）。?k1219ed=0 で前
const K1219ED_OFF = typeof location !== 'undefined' && /[?&]k1219ed=0\b/.test(location.search);
function k02EdgeKeep(rt, dt) {
  const A = rt.army, P = rt.player?.u; if (!A || !P) return;
  const lim = rt.world?.def?.moveLim || 250 * WD, L = lim - 0.6;
  for (const u of A.units) {
    if (!u.alive || u.gone || u.isPlayer || u.team !== P.team) continue;
    const x = u.pos.x, z = u.pos.z;
    if (x > L || x < -L || z > L || z < -L) { u.pos.x = Math.max(-L, Math.min(L, x)); u.pos.z = Math.max(-L, Math.min(L, z)); u.mesh?.position.set(u.pos.x, u.mesh.position.y, u.pos.z); }
  }
  if ((rt._k02edT = (rt._k02edT || 0) - dt) > 0) return;
  rt._k02edT = 1;
  const G = lim - 6, cl = (q) => { if (q) { q.x = Math.max(-G, Math.min(G, q.x)); q.z = Math.max(-G, Math.min(G, q.z)); } };
  for (const g of A.groups) { if (g.team !== P.team || g.fixed) continue; cl(g.anchor); cl(g.dest); }
}
// 12/20 03:25 UTC クラウド（持ち主 k02・act bot --mobile 0308／0314 の『敵を前に二十秒止まった』＝共通の『味方の新手』の残り二〜三人が
//   ord=hold のまま砦の北 (-138,-277)(-146,-336) で敵を前に立っていた）→ 二秒ごとに、三十m 内に敵の立つ hold の味方の新手を attack にして寄せる
//   （数・刃は同じ・筋書きで立たせる組 fixed／keep は触らない）。?k1220sh=0 で前
const K1220FO_OFF = typeof location !== 'undefined' && /[?&]k1220fo=0\b/.test(location.search);
// 12/23 01:50 UTC クラウド（持ち主 k02・act bot --mobile 0136 の 531秒 型＝着いて待つ：一柳直盛の手 十二人が attack・的なしのまま (-138,-254) で二十秒）
//   六人以下だけ見ていたので十二人の組が外れていた → 二十四人以下の組まで同じく探す間合いを広げ六十m 内の敵を的にする（数・刃は同じ・?k1223fc=0 で前）
const K1223FC_OFF = typeof location !== 'undefined' && /[?&]k1223fc=0\b/.test(location.search);
const K1223YE_OFF = typeof location !== 'undefined' && /[?&]k1223ye=0\b/.test(location.search);
const K1223YW_OFF = typeof location !== 'undefined' && /[?&]k1223yw=0\b/.test(location.search);
const K1223ST_OFF = typeof location !== 'undefined' && /[?&]k1223st=0\b/.test(location.search);
const K1224YE_OFF = typeof location !== 'undefined' && /[?&]k1224ye=0\b/.test(location.search);
const K1224YL_OFF = typeof location !== 'undefined' && /[?&]k1224yl=0\b/.test(location.search);
const K1224WF_OFF = typeof location !== 'undefined' && /[?&]k1224wf=0\b/.test(location.search);
// 12/26 11:50 UTC クラウド（持ち主 k02・act bot --mobile 描かず 1139 の止まり＝浅野幸長の後ろの備 一 の残り二人が ord=move のまま (-156,-303) で 577〜648秒動かず）：
//   上の『二人以下の残りは本人の脇へ寄る』（k1223st）の move は着いた後の下知（onArrive）を持つので、下の『動かない move は攻めへ戻す』（k1223mv）から外れ、
//   寄る先に届かないと move のまま立ち続けた → k1223st の寄りも六秒動かなければ攻めへ戻す（十秒後に k1223st がまた本人の今の脇へ寄せ直す。数・刃は同じ・?k1226sm=0 で前）
const K1226SM_OFF = typeof location !== 'undefined' && /[?&]k1226sm=0\b/.test(location.search);
// 12/27 07:45 UTC クラウド（持ち主 k02・12/27 06:02 の足跡＝逆寄せの間、一柳直盛の手 二人が取って返す新手の弓の二m に六十秒立ち atk 無し）：
//   波の兵は本人でない刃を止める（k1219wt）ので味方は斬れず、上の『八m 内に敵が居れば寄らない』が波の兵を数えて本人の脇へ寄らなかった
//   → 逆寄せの間の二人以下の残りの寄りは、八m 内の敵から波の兵を外して見る（波の数・強さ・本人が討つ決まり・兵の出し入れは同じ・?k1227wx=0 で前）
const K1227WX_OFF = typeof location !== 'undefined' && /[?&]k1227wx=0\b/.test(location.search);
const K1227NH_OFF = typeof location !== 'undefined' && /[?&]k1227nh=0\b/.test(location.search);   // 12/27 二人以下の味方の新手の hold も三十m の敵で攻めに
const K1227NF_OFF = typeof location !== 'undefined' && /[?&]k1227nf=0\b/.test(location.search);   // 12/27 二人以下の残りが八m の敵を前に立つ時はその敵を的に
// 12/26 12:10 UTC クラウド（持ち主 k02・act bot --mobile 描かず 1151-2 の止まり＝味方の新手 二人が ord=move・行き先無しのまま (-190,-338) で 347秒から二十秒）：
//   下の『動かない move は攻めへ戻す』は続きの段と逆寄せの間だけ見ていた → 段の間（dp.on）も、行き先の無い move の組は同じく六秒で攻めへ戻す（数・刃は同じ・?k1226dm=0 で前）
const K1226RW_OFF = typeof location !== 'undefined' && /[?&]k1226rw=0\b/.test(location.search);
const K1226RN_OFF = typeof location !== 'undefined' && /[?&]k1226rn=0\b/.test(location.search);
const K1226CR_OFF = typeof location !== 'undefined' && /[?&]k1226cr=0\b/.test(location.search);
const K1226MF_OFF = typeof location !== 'undefined' && /[?&]k1226mf=0\b/.test(location.search);
const K1226DM_OFF = typeof location !== 'undefined' && /[?&]k1226dm=0\b/.test(location.search);
const K1223MV_OFF = typeof location !== 'undefined' && /[?&]k1223mv=0\b/.test(location.search);
const K1227SF_OFF = typeof location !== 'undefined' && /[?&]k1227sf=0\b/.test(location.search);
const K1227NN_OFF = typeof location !== 'undefined' && /[?&]k1227nn=0\b/.test(location.search);   // 12/27 逆寄せの間、六人以下の的なしの組は九十m まで探す
const K1227FX_OFF = typeof location !== 'undefined' && /[?&]k1227fx=0\b/.test(location.search);   // 12/27 終の逆寄せの間、筋書きの組（fixed）の二人以下の残りも的を探す   // 12/27 続きの段の六人以下の的なしの組も探す
const K1220SH_OFF = typeof location !== 'undefined' && /[?&]k1220sh=0\b/.test(location.search);
function k02FreshGo(rt, dt) {
  if ((rt._k02shT = (rt._k02shT || 0) - dt) > 0) return;
  rt._k02shT = 2;
  const A = rt.army, P = rt.player?.u; if (!A || !P) return;
  for (const g of A.groups) {
    if (g._k02fo && g.focus && (!g.focus.alive || g.focus.gone || g.focus.fleeing || g.focus.downed)) { g.focus = null; g._k02fo = false; }
    // 12/27 16:45 UTC クラウド（持ち主 k02・描かずの足跡 _k02_lone.mjs 二本：終の逆寄せの間、浅野の二の備 一・味方の新手の残り一人〔筋書きの組 fixed〕が ord=attack・的なしで
    //   十三〜四十五m（味方の新手は三〜五m）に波でない敵を前に四十秒立つ＝下の『二人以下の残り』（k1223st）は fixed を東の組の外は見ず、どの枝にも拾われなかった）
    //   → 逆寄せの間、的を持つ兵の無い fixed の二人以下の攻めの組は、十秒ごとに六十m 内の波でない敵を組の的にする（波は本人の受け持ちのまま・数・刃・兵の出し入れは同じ・?k1227fx=0 で前）
    if (g.fixed && g.team === P.team && g !== rt.flags.east) {
      const fxOn = !K1227FX_OFF && rt._k780j && !rt._k780j.done && !g.keep && !g.isPlayerSquad && !g.routed && g.count && g.count <= 2 && g.order === 'attack' && !g.focus && !g.units.some((x) => x.alive && (x.target || x.atk));
      if (!fxOn) g._k02fxT = 0;
      else if ((g._k02fxT = (g._k02fxT || 0) + 2) >= 10) {
        g._k02fxT = 0;
        const u = g.units.find((x) => x.alive && !x.gone), wg = rt._k780j.wave?.g;
        const e = u && A.nearestEnemy(u, 60, (o) => !o.fleeing && !o.isStruct && !o.downed && !o.noTarget && (!wg || o.group !== wg));
        if (e) { g.focus = e; g._k02fo = true; }
      }
    }
    // 12/23 06:20 UTC クラウド（持ち主 k02・act bot --mobile 0311／0602 の『着いて待つ』＝山内一豊の手が東の浅瀬 (128,-12) で attack・的なしのまま二十秒）：
    //   筋書きで持ち場を動かす組（fixed）なので下の探しから外れていた → 的を持つ兵が一人も無く六十m 内に敵が立てば、その一人を的にして寄せる（数・刃は同じ・?k1223ye=0 で前）
    if (!K1223YE_OFF && g === rt.flags.east && g.order === 'attack' && !g.routed && g.count && !g.focus && !g.units.some((x) => x.alive && (x.target || x.atk))) {
      const u = g.units.find((x) => x.alive && !x.gone);
      // 12/27 08:15 UTC 同じ持ち主（06:02 の足跡②＝逆寄せの間、山内一豊の手の残り一人が十〜十六m に波の兵を見て的にしても刃が通らず立つ）
      //   → 逆寄せの間は波の組の兵を的に選ばず、九十m に他の敵が無ければ下の『二人以下は本人の脇へ寄る』へ回す（波の数・強さは同じ・?k1227wx=0 で前）
      const wgE = !K1227WX_OFF && rt._k780j && !rt._k780j.done && rt._k780j.wave?.g;
      const ok = (o) => !o.fleeing && !o.isStruct && !o.downed && !o.noTarget && (!wgE || o.group !== wgE);
      // 12/23 17:40 UTC 同じ持ち主（act bot --mobile 1726 の 106秒 型＝着いて待つ：山内一豊の手 五人が (129,-12) で二十秒・的なし）：
      //   止まりの見張りは六十m 内の柵・倒れた敵も数えるが、ここは立つ兵だけを六十m で探していた → 六十m に居なければ九十m まで探して寄せる（数・刃は同じ・?k1223yw=0 で前）
      const e = u && (A.nearestEnemy(u, 60, ok) || (!K1223YW_OFF && A.nearestEnemy(u, 90, ok)));
      if (e) { g.focus = e; g._k02fo = true; }
      // 12/24 01:50 UTC 同じ持ち主（act bot --mobile 2346 の 91秒 型＝着いて待つ：山内一豊の手が東の浅瀬を渡り終え、九十m 内に敵の無い北岸 (129,-10) で段4〔米野〕まで待つ）
      //   → 河田の渡しの段〜その後の休み（dp.i 2〜3）の間、九十m に敵が無ければ六秒ごとに持ち場を北岸を西へ四十m ずつ移し、河田の北岸の守り（木造の鉄砲）の横へ寄せる。
      //   本人の七十m 内・河田の守りの五十m 手前より先へは寄せない（本人の受け持ちを取らない・数・刃は同じ・?k1224ye=0 で前）
      else if (!K1224YE_OFF && u && rt.flags.eastCross && !rt.flags.eastGo && rt.flags.dp && (rt.flags.dp.i === 2 || rt.flags.dp.i === 3) && (g._k02yeT = (g._k02yeT || 0) + 2) >= 6) {
        g._k02yeT = 0;
        const c = g.center(), nx = Math.max(NORTH.x + 50, c.x - 40), nz = -50 * WD;
        if (nx < c.x - 4 && Math.hypot(nx - P.pos.x, nz - P.pos.z) > 70) { g.anchor = { x: nx, z: nz }; g.dest = null; g.path = null; g.seekRange = Math.max(g.seekRange || 0, 70); }
      }
      // 12/24 02:00 UTC 同じ持ち主（act bot --mobile 0148 の 779秒 型＝着いて待つ：終の逆寄せの間、山内一豊の手の残り一人が (-100,-277) で二十秒・的なし）：
      //   筋書きの組（fixed）なので下の『二人以下の残りは本人の脇へ寄る』から外れていた → 九十m に敵が無い二人以下の残りは同じく本人の脇へ寄せる（数・刃は同じ・?k1224yl=0 で前）
      if (K1224YL_OFF || e || g.count > 2) continue;
    }
    // 12/23 03:05 UTC クラウド（持ち主 k02・act bot --mobile 0240／0252 の『敵を前に二十秒止まった』の半ば＝組の残り一人が止まる：
    //   手勢 (-144,-294)・浅野幸長の後ろの備 一 (-237,-130) 二百九十一〜三百三十一秒・一柳直盛の手 (-90,-275)・味方の新手 (-72,-283)）
    //   → 二人以下の残りの組が十秒続けて誰も斬り合わなければ、本人の脇（後ろ六m）へ駆けて寄り、着いたら攻めに戻す（数・刃は同じ・?k1223st=0 で前）
    if (!K1223ST_OFF && g.team === P.team && (!g.fixed || (!K1224YL_OFF && g === rt.flags.east)) && !g.keep && !g.isPlayerSquad && !g.routed && g.count && g.count <= 2 && (g.order === 'attack' || g.order === 'hold') && (rt.flags.dp?.on || (rt._k780j && !rt._k780j.done))) {
      // 12/27 12:25 UTC 同じ持ち主（act bot --mobile 1207-2 の 638〜703秒 型＝持ち場で待つ：味方の新手 二人の組二つが ord=hold のまま (-111,-315) で敵を前に立つ ×6）：
      //   下の『三十m 内に敵の立つ hold の味方の新手を攻めに』（k1220sh）は、二人以下の組がこの枝で先に continue して届いていなかった → ここでも同じく攻めに（数・刃・兵の出し入れは同じ・?k1227nh=0 で前）
      if (!K1227NH_OFF && g.order === 'hold' && g.name === '味方の新手' && !g.fixed) { const u1 = g.units.find((x) => x.alive && !x.gone); if (u1 && A.nearestEnemy(u1, 30, (o) => !o.fleeing && !o.isStruct && !o.downed)) { g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 35); } }
      if (g.units.some((x) => x.alive && x.atk)) g._k02idle = 0;
      else if ((g._k02idle = (g._k02idle || 0) + 2) >= 10) {
        const u = g.units.find((x) => x.alive && !x.gone);
        const wg = !K1227WX_OFF && rt._k780j && !rt._k780j.done && rt._k780j.wave?.g;
        // 12/27 12:10 UTC 同じ持ち主（act bot --mobile 1155 の 709秒・714秒 型＝敵の前で歩けず：味方の新手・池田長吉の手の残り一人が ord=attack・foc 無しで八m 内の敵を前に二十秒）：
        //   八m 内に敵が居ると寄りもせず的も持たせず十秒ごとに数え直すだけだった → その敵（波の兵でない・狙える者）を組の的にして斬り掛からせる（数・刃・兵の出し入れは同じ・?k1227nf=0 で前）
        const ne = u && A.nearestEnemy(u, 8, (o) => !o.fleeing && !o.isStruct && !o.downed && (!wg || o.group !== wg));
        if (ne && !K1227NF_OFF && !ne.noTarget && !g.focus) { g.focus = ne; g._k02fo = true; }
        if (u && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 12 && !ne) { const x = P.pos.x + (g.id % 2 ? 5 : -5), z = P.pos.z + 6; g.focus = null; g._k02fo = false; k02Move(g, x, z); g._k02stMv = !K1226SM_OFF; g._k02mvAt = null; g._k02mvIdle = 0; g.onArrive = (gg) => { gg._k02stMv = false; gg.order = 'attack'; gg.anchor = { x, z }; }; }
        g._k02idle = 0;
      }
      continue;
    }
    // 12/23 23:55 UTC クラウド（持ち主 k02・act bot --mobile 2337 の 371〜511秒 型＝着いて待つ：一柳直盛の手 八人が ord=move・着いた後の下知（onArrive）無しのまま
    //   (-123,-248) で百四十秒動かず＝砦の段の寄せ（k02RestGather・paceFree の move）が段の後も残り、上の二つの探しは attack／hold だけを見ていた）
    //   → 続きの段と終の逆寄せの間、着いた後の下知の無い move の味方の組が六秒続けて一m も動かなければ、その場を持ち場に攻めへ戻す（数・刃は同じ・?k1223mv=0 で前）
    if (!K1223MV_OFF && g.team === P.team && g.order === 'move' && (!g.onArrive || g._k02stMv) && !g.fixed && !g.keep && !g.isPlayerSquad && !g.routed && g.count && (rt.flags.k652m === 'on' || (rt._k780j && !rt._k780j.done) || (!K1226DM_OFF && rt.flags.dp?.on && !g.dest))) {
      const c = k02Core(g), q = g._k02mvAt;
      if (q && Math.hypot(c.x - q.x, c.z - q.z) < 1) {
        if ((g._k02mvIdle = (g._k02mvIdle || 0) + 2) >= 6) { if (g._k02stMv) { g._k02stMv = false; g.onArrive = null; } g.order = 'attack'; g.dest = null; g.paceFree = false; g.anchor = { x: c.x, z: c.z }; g.seekRange = Math.max(g.seekRange || 0, 35); g._k02mvIdle = 0; g._k02mvAt = null; }
      } else { g._k02mvAt = { x: c.x, z: c.z }; g._k02mvIdle = 0; }
      continue;
    }
    // 03:45 同じ持ち主（0331：一柳直盛の手の残り四人が ord=attack のまま (-116,-358) で『着いて待つ』二十秒）：続きの段の間は、攻めの組で的を持つ兵が一人も無い時も同じく探す間合いを広げる
    // 12/27 14:20 UTC 同じ持ち主（act bot --mobile 描かず 1401-2 の 467秒 型＝着いて待つ：一柳直盛の手 六人が続きの段の間 (-132,-262) で attack・的なしのまま二十秒）：
    //   この探しは逆寄せの波（_k780j）の間だけ、下の k1226mf は七人より多い組だけを見て、続きの段（k652m）の六人以下の組はどこにも拾われなかった
    //   → 続きの段の間も六人以下の組はこの探しに入れる。ただし本人の四十m 内の敵（本人の受け持ち）は的にしない（数・刃・兵の出し入れは同じ・?k1227sf=0 で前）
    const sfOn = !K1227SF_OFF && rt.flags.k652m === 'on' && g.count <= 6 && !(rt._k780j && !rt._k780j.done);
    if (g.team === P.team && g.order === 'attack' && ((rt._k780j && !rt._k780j.done) || sfOn) && !g.fixed && !g.keep && !g.isPlayerSquad && !g.routed && g.count && g.count <= (K1223FC_OFF ? 6 : 24) &&
      !g.units.some((x) => x.alive && (x.target || x.atk))) {
      const u = g.units.find((x) => x.alive && !x.gone);
      if ((g.seekRange || 0) < 35 && u && A.nearestEnemy(u, 30, (o) => !o.fleeing && !o.isStruct && !o.downed)) g.seekRange = 35;
      // 12/20 04:50 同じ持ち主（act bot 0436：一柳直盛の手の六人が (-125,-277) で『着いて待つ』二十秒・seekRange 35 でも敵の寄りが38m の外では十四m しか探さない）
      //   → 六十m 内に立つ敵が居れば、その一人を的（focus）にして寄せる。的が倒れたら外す（?k1220fo=0 で前）
      if (u && !K1220FO_OFF && !g.focus) {
        // 12/23 02:10 同じ持ち主（0150：竹藪の伏兵の段を味方が先に払い本人は討0で負け）：七人より多い組は、本人の四十m 内の敵（本人の受け持ち）を的にしない
        const fe = (o) => !o.fleeing && !o.isStruct && !o.downed && !o.noTarget && ((g.count <= 6 && !sfOn) || Math.hypot(o.pos.x - P.pos.x, o.pos.z - P.pos.z) > 40);
        // 12/27 18:30 UTC 同じ持ち主（act bot --mobile 描かず 1821-1 の 602秒 型＝着いて待つ：終の逆寄せの間、池田長吉の手 五人が (-119,-299) で attack・的なしのまま二十秒）：
        //   止まりの見張りは六十m 内の柵・倒れた敵も数えるが、ここは立つ敵を六十m でしか探さず、六十〜九十m の敵を前に立っていた（12/23 の山内一豊の手 k1223yw と同じ根）
        //   → 逆寄せの波の間、六人以下の組は六十m に居なければ九十m まで探して寄せる（数・刃・兵の出し入れは同じ・?k1227nn=0 で前）
        const e = A.nearestEnemy(u, 60, fe) || (!K1227NN_OFF && !sfOn && g.count <= 6 && A.nearestEnemy(u, 90, fe));
        if (e) { g.focus = e; g._k02fo = true; }
      }
      // 12/24 10:40 UTC クラウド（持ち主 k02・act bot --mobile 描かず 1016 の止まり＝終の逆寄せ 622〜678秒に池田長吉の手 十・浅野幸長の先手 十二が
      //   attack・的なしのまま本人の四十〜七十m 後ろ (-115,-271)(-108,-242) に立ち、波は本人ひとりに寄る＝周りの味方が見ているだけ）
      //   → 逆寄せの波が出ている間、的の無い七人より多い組の持ち場を、六秒ごとに本人から今の向きのまま二十二m の所へ寄せる。
      //   的は前の通り本人の四十m 外の敵だけ（本人の受け持ちを取らない）・波の兵の受ける刃は波の守り（k1219wt）のまま・数は同じ。?k1224wf=0 で前
      if (!K1224WF_OFF && !sfOn && !g.focus && g.count > 6 && rt._k780j?.wave?.g && (g._k02wfT = (g._k02wfT || 0) + 2) >= 6) {
        g._k02wfT = 0;
        const c = g.center(), dx = c.x - P.pos.x, dz = c.z - P.pos.z, d = Math.hypot(dx, dz);
        if (d > 32) { g.anchor = { x: P.pos.x + dx / d * 22, z: P.pos.z + dz / d * 22 }; g.dest = null; g.path = null; }
      }
      continue;
    }
    // 12/26 13:50 UTC クラウド（持ち主 k02・act bot --mobile 描かず 1339 の止まり＝続きの段の間 462〜759秒、池田長吉の手 十七人が attack・的なしのまま
    //   砦の南の木戸 (-136,-282) に三百秒立ち、本人は砦の北の外で段の敵と斬り合う＝上の二つの寄せは逆寄せの波（_k780j）の間だけ見ていた）
    //   → 続きの段（k652m）の間も、的の無い七人より多い攻めの組が本人の六十m より遠ければ、六秒ごとに持ち場を本人から今の向きのまま三十m の所へ寄せる
    //   （的は取らせない＝本人の受け持ちを取らない・数・刃・兵の出し入れは触らない・?k1226mf=0 で前）
    if (!K1226MF_OFF && g.team === P.team && g.order === 'attack' && rt.flags.k652m === 'on' && !g.fixed && !g.keep && !g.isPlayerSquad && !g.routed && g.count > 6 && !g.focus &&
      !g.units.some((x) => x.alive && (x.target || x.atk)) && (g._k02mfT = (g._k02mfT || 0) + 2) >= 6) {
      g._k02mfT = 0;
      const c = g.center(), dx = c.x - P.pos.x, dz = c.z - P.pos.z, d = Math.hypot(dx, dz);
      if (d > 60) { g.anchor = { x: P.pos.x + dx / d * 30, z: P.pos.z + dz / d * 30 }; g.dest = null; g.path = null; }
      continue;
    }
    if (g.team !== P.team || g.order !== 'hold' || g.fixed || g.keep || g.isPlayerSquad || g.routed || !g.count || g.name !== '味方の新手') continue;
    const u = g.units.find((x) => x.alive && !x.gone);
    if (u && A.nearestEnemy(u, 30, (o) => !o.fleeing && !o.isStruct && !o.downed)) { g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 35); }
  }
}
// 12/23 12:50 UTC クラウド（持ち主 k02・12:00 の【未・次の手】：続きの四段〔渡し場・町口・竹藪・旗奉行〕の本人の討ちが 0／0／1＝味方の寄りの数を抑えても、
//   段の敵は本人の前に来る前に味方の刃と遠くの押し合いの損耗で崩れて段が進む）→ 逆寄せの波（12/19 k1219wt・wd・ql）と同じく、続きの段の敵の兵は
//   本人の二十五m より外にいる間は本人でない刃を四分、内に来たら二割五分に（一秒ごとに見直す）。遠くの押し合いの損耗では倒さない（noQualityLoss）。
//   数・本人への強さ・寄せ方（hunt）は同じ。?k1223mg=0 で前
// 12/23 14:55 UTC クラウド（持ち主 k02・13:32 の【未・次の手】：段の敵は大半が本人の二十五m 内で横に詰まった味方の刃〔二割五分〕に倒れ、
//   二十五m 外でも騎馬の突きで転ぶ・落馬の傷〔刃の割りを通らない道〕で倒れていた）→ 本人の十m より外は味方の刃を一割、十m 内だけ二割五分。
//   十m より外の間は命の下限（六分）を付けて転び・落馬の傷では倒れない。数・本人への強さ・寄せ方は同じ。?k1223mt=0 で前
const K1223MT_OFF = typeof location !== 'undefined' && /[?&]k1223mt=0\b/.test(location.search);
const K02MT_FLOOR = new WeakSet();
const K1224HB_OFF = typeof location !== 'undefined' && /[?&]k1224hb=0\b/.test(location.search);
const K1223MG_OFF = typeof location !== 'undefined' && /[?&]k1223mg=0\b/.test(location.search);
function k02MoreGuard(rt, dt) {
  const F = rt.flags;
  if (F.k652m !== 'on' || !F.dp?.on || (rt._k02mgT = (rt._k02mgT || 0) - dt) > 0) return;
  rt._k02mgT = 1;
  const C = F.dp.cur, p = rt.player?.u?.pos;
  if (!C?.groups || !p) return;
  // 12/24 06:50 UTC クラウド（持ち主 k02・05:10 の【未・次の手】＝続きの段の立ち尽くし・act bot --mobile 描かず 0622 の足跡）：竹藪の伏兵は ord=move のまま本人の百十八m 先、
  //   旗奉行の備・鉄砲は ord=hold・的無し（hunt の的が外れた）で八十七〜百二m 先に立ち、本人は (-126,-358) に速0 で立ち続け、段は味方が払って本人の討ち0〜1
  //   → 続きの段の間、本人の四十m より外で的を持たない段の敵の組は、本人を的にして攻めへ（hunt を戻すだけ・数・強さは同じ・?k1224hb=0 で前）
  if (!K1225GS_OFF) k02GunStand(rt, C, p);
  if (!K1225AP_OFF) k02ApproachClock(rt, C, p);
  if (!K1224HB_OFF && rt.player?.u?.alive) for (const g of C.groups) {
    if (!g?.count || g.routed || g.order === 'flee' || g.order === 'retreat' || g.focus === rt.player.u || g.team === rt.player.u.team || g._k02stand) continue;
    const u = g.units.find((x) => x.alive && !x.gone && !x.fleeing);
    if (u && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 40) { g.focus = rt.player.u; g.order = 'attack'; g.dest = null; g.onArrive = null; g.seekRange = Math.max(g.seekRange || 0, 35); }
  }
  for (const g of C.groups) if (g?.count) for (const u of g.units) if (u.alive && !u.fleeing) {
    const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
    if (K1223MT_OFF) { u.takeNonPlayer = d > 25 ? 0.04 : 0.25; u.noQualityLoss = true; continue; }
    u.takeNonPlayer = d > 25 ? 0.04 : d > 10 ? 0.1 : 0.25;
    u.noQualityLoss = true;
    // 刃を通らない倒れ（騎馬の突きで転ぶ・落馬の傷）は命の下限で止める。本人の十m 内に来たら外す
    if (d > 10) { if (!(u.hpFloor > 0)) { u.hpFloor = 0.06; K02MT_FLOOR.add(u); } }
    else if (K02MT_FLOOR.has(u)) { u.hpFloor = 0; K02MT_FLOOR.delete(u); }
    // 12/23 19:20 本人の十二m 内の兵は、ひとりずつの恐れで退かない（組の崩れも本人の十m 内に兵が居る間は止める・k02NearHold）
    if (!K1223NH_OFF && d < 12) { u.turnBack = Math.max(u.turnBack || 0, rt.army.time + 1.3); if (d < 10) g._k02near = rt.army.time + 1.3; }
  }
}
// 12/25 10:55 UTC クラウド（持ち主 k02・10:12 の【未・次の手】＝渡し場で本人が鉄砲組〔六人・hunt〕の十四m 内に入り十一秒で命百→二十七、槍組と斬り合えず討1）：
//   続きの段の鉄砲組は本人を追って槍の前まで寄せていた（hunt）。鉄砲は槍の後ろから撃つ物なので、同じ段に槍・侍の組が三人より多く残る間は、
//   鉄砲組が本人の三十m 内へ来たらそこで足を止めて構え（持ち場をその場に・的は本人のまま撃つ）、槍の組が本人へ寄る。
//   本人が四十五m より離れるか、槍の組が三人を切ったら、前の通り本人へ寄せる。数・弾の強さ・撃つ数は同じ（易しくしない）。?k1225gs=0 で前
const K1225GS_OFF = /[?&]k1225gs=0\b/.test(globalThis.location?.search || '');
//   町口のように鉄砲組を討つのが任務の段は止めない（act bot 1053：町口で鉄砲組が三十m 先に止まり〔失〕）
function k02GunStand(rt, C, p) {
  const P = rt.player?.u, groups = C.groups, ob = (rt.objectives || []).find((x) => x.id === 'dp')?.text;
  if (!P?.alive) return;
  // 12/25 11:20 竹藪の伏兵の段（1102 の二本目）で脇の鉄砲が三十m 先に止まって討ち残り、四十五秒の刻で〔失〕→ 槍の組を払うのが任務の段（渡し場）だけにする
  const ot = typeof ob === 'string' ? ob : '';
  if (/鉄砲/.test(ot) || !/槍/.test(ot)) { for (const g of groups) if (g?._k02stand) { g._k02stand = false; g.focus = P; g.order = 'attack'; } return; }
  const gunny = (g) => { let n = 0, m = 0; for (const u of g.units) if (u.alive && !u.gone) { m++; if (u.type === 'gun') n++; } return m > 0 && n * 2 >= m; };
  let blades = 0;
  for (const g of groups) if (g?.count && !g.routed && g.team !== P.team && g.order !== 'flee' && g.order !== 'retreat' && !gunny(g)) blades += g.count;
  for (const g of groups) {
    if (!g?.count || g.team === P.team) continue;
    const c = g._k02gsC || (g._k02gsC = { x: 0, y: 0, z: 0 });
    if (g.routed || g.order === 'flee' || g.order === 'retreat' || !gunny(g)) { g._k02stand = false; continue; }
    g.center(c);
    const d = Math.hypot(c.x - p.x, c.z - p.z);
    // 11:25 渡し場の段（1113 の二本目）で止まった鉄砲が討ち残り、四十五秒の刻で〔失〕→ 段の初めの二十五秒だけ止め、後は前の通り寄せる
    const late = rt.t - (C.t0 || 0) > 25;
    if (!g._k02stand && blades > 3 && d < 30 && !late) {
      g._k02stand = true; g.order = 'hold'; g.dest = null; g.onArrive = null;
      if (g.anchor) { g.anchor.x = c.x; g.anchor.z = c.z; }
      g.facing = Math.atan2(p.x - c.x, p.z - c.z);
    } else if (g._k02stand && (blades <= 3 || d > 45 || late)) {
      g._k02stand = false; g.focus = P; g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 35);
    }
  }
}
// 12/25 11:50 UTC クラウド（持ち主 k02・11:30 の【未・次の手】＝町口の段〔七十五秒の刻〕が刻の際で〔失〕し戦ごと負け）：刻限のある続きの段（町口・旗奉行）は、
//   段の敵が段の場所から本人の所まで歩いて来る間も刻を数えていた（本人が段の敵と組める前に二十〜三十秒が減る）。本人の二十五m 内に段の敵が一人も来ていない間は、
//   刻の数え始めを後ろへずらす（ずらすのは三十秒まで・本人が一度でも組んだら止める）。敵の数・強さ・刻の長さ・寄せ方は同じ（易しくしない）。?k1225ap=0 で前
const K1225AP_OFF = /[?&]k1225ap=0\b/.test(globalThis.location?.search || '');
function k02ApproachClock(rt, C, p) {
  const s = C.s, now = rt.t || 0, last = C._k02apT ?? now;
  C._k02apT = now;
  if (C._k02eng || !s || !Number.isFinite(s.limit) || s.kind !== 'fight') return;
  for (const g of C.groups) if (g?.count && !g.routed) for (const u of g.units) if (u.alive && !u.fleeing && Math.abs(u.pos.x - p.x) < 25 && Math.abs(u.pos.z - p.z) < 25 && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 25) { C._k02eng = true; return; }
  const add = Math.min(now - last, 30 - (C._k02apS || 0));
  if (add > 0) { C.t0 += add; C._k02apS = (C._k02apS || 0) + add; }
}
// 12/24 04:45 UTC クラウド（持ち主 k02・03:40 の【未・次の手】＝段1〜3 の本人の討ちの揺れ）：act bot --mobile 描かず 0431 の足跡（倒しの手を写す）で、
//   段2（河田の渡し）の北岸の鉄砲組と旗本は124〜134秒に十九人が本人の十〜二十m 横の味方の足軽・侍の刃に倒れ（本人の討ち3）、段3（米野）も本人が着く前に
//   百々の旗本が四人まで削られていた（段2 討3・段3 討2）→ 続きの段（k1223mg・mt）と同じく、段2・段3 の敵は本人の二十五m 外で本人でない刃を四分・
//   十m 外は一割・十m 内だけ二割五分、十m 外は命の下限六分で転び・落馬の傷では倒れない。崩れたら外す。数・本人への強さ・寄せ方は同じ。?k1224fg=0 で前
const K1224FG_OFF = typeof location !== 'undefined' && /[?&]k1224fg=0\b/.test(location.search);
const K02FG_SET = new Set();
function k02FrontGuard(rt, dt) {
  const F = rt.flags;
  if ((rt._k02fgT = (rt._k02fgT || 0) - dt) > 0) return;
  rt._k02fgT = 1;
  const D = F.dp, p = rt.player?.u?.pos;
  const on = !!(D?.on && F.k652m !== 'on' && p && D.cur?.groups && (D.i === 2 && !F.northBroke || D.i === 4 && !F.yonenoBroke));
  if (!on) {
    if (K02FG_SET.size) { for (const u of K02FG_SET) { delete u.takeNonPlayer; if (K02MT_FLOOR.has(u)) { u.hpFloor = 0; K02MT_FLOOR.delete(u); } } K02FG_SET.clear(); }
    return;
  }
  for (const g of D.cur.groups) if (g?.count && !g.routed) for (const u of g.units) if (u.alive && !u.fleeing) {
    const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
    u.takeNonPlayer = d > 25 ? 0.04 : d > 10 ? 0.1 : 0.25;
    K02FG_SET.add(u);
    if (d > 10) { if (!(u.hpFloor > 0)) { u.hpFloor = 0.06; K02MT_FLOOR.add(u); } }
    else if (K02MT_FLOOR.has(u)) { u.hpFloor = 0; K02MT_FLOOR.delete(u); }
  }
}
// 12/23 19:20 UTC クラウド（持ち主 k02・18:25 の【未・次の手】②：竹藪の伏兵九人が本人の六〜十一m に来ても五秒で五人倒れ、残る四人が
//   b_depth.js の『四人を切った組は noRout を外し士気十五』と兵ひとりずつの恐れ〔army_morale.js の turnBack の無い者の退き〕で崩れ、本人の討0）
//   → 続きの段の敵は、本人の十二m 内の兵は恐れで退かず、本人の十m 内に兵が居る組は毎コマ noRout・士気三十を下限に（本人から離れて1.3秒で外れる）。
//   数・本人への強さ・寄せ方は同じ。?k1223nh=0 で前
const K1223NH_OFF = typeof location !== 'undefined' && /[?&]k1223nh=0\b/.test(location.search);
function k02NearHold(rt) {
  const F = rt.flags;
  if (K1223NH_OFF || F.k652m !== 'on' || !F.dp?.on) return;
  const C = F.dp.cur, now = rt.army?.time || 0;
  if (!C?.groups) return;
  for (const g of C.groups) if (g?.count >= 2 && g._k02near > now && !g.routed) { g.noRout = true; if (g.morale < 30) g.morale = 30; }
  // 12/25 10:05 UTC クラウド（持ち主 k02・k1225ck の続き）：上限で削らずに出した続きの段の組も、携帯の間引き（tedoMemCap）が百m 外の組として外し、
  //   町口の十五人が出て六秒で一人になっていた（act bot 0946 の足跡）→ 続きの段の敵の兵は筋書きの控え（keepReal）として間引かない。崩れて逃げる兵は前の通り外れる
  if (!K1225CK_OFF) for (const g of C.groups) if (g?.count && !g.routed) for (const u of g.units) if (u.alive && !u.keepReal && !u.fleeing) u.keepReal = true;
}
const K1225CK_OFF = /[?&]k1225ck=0\b/.test(globalThis.location?.search || '');
{ const u0 = k02_kawada.update; k02_kawada.update = function (rt, dt) { const r = u0 ? u0.call(this, rt, dt) : undefined; k652Escort(rt, dt, !K1212ES_OFF && !!rt.flags.k02AwaitWave); if (!K1219ED_OFF) k02EdgeKeep(rt, dt); if (!K1220SH_OFF) k02FreshGo(rt, dt); if (!K1223MG_OFF) { k02MoreGuard(rt, dt); k02NearHold(rt); } if (!K1224FG_OFF) k02FrontGuard(rt, dt); return r; }; }
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名
addMeisho(k02_kawada, [['小屋場島', ISLE], ['米野', YONENO], ['新加納の砦', SHINKANO]]);
// 12/23 17:55 UTC クラウド（持ち主 k02・act bot --mobile 1738：終の逆寄せ八波が一人ずつ・本人の百六十七m 先に立ち四十九秒で尽きて討1・戦が五百九十秒で締まった）：
//   共通の本物の兵の上限（K1270・既定150）で波が削られていた（k780Live は250 の頃の空きで数える）→ 波は十八人までは上限で削らない（共通の口 k780CapKeep・上田／諏訪原と同じ・?k1223cap=0 で前）
if (!/[?&]k1223cap=0\b/.test(globalThis.location?.search || '')) k02_kawada.k780CapKeep = 18;
// 12/24 09:45 UTC クラウド（持ち主 k02・act bot --mobile 描かず 0938 の足跡：終の逆寄せの二波目が本人の四十二→四m へ寄る十四〜十九秒、
//   本人は (-153,-337) に速0 で立ち、戦の頭が呼ばれず（共通の首の長押しが三秒ずつ続いた・逆寄せの記録『止19』）→ 逆寄せの波の兵が本人の十八m 内へ来ている間は
//   首の長押しをしない（bot の頭だけ・波が遠い・尽きた間は前の通り首を取る・?k1224nh2=0 で前）
// 12/25 19:10 UTC クラウド（持ち主 k02・米野の段の立ち往生）：act bot --mobile 描かず 1855 の足跡で、段③の初め（行き先の米野は百二十五m 先）に
//   本人が倒した亡骸の間を一つ十秒ずつ歩き回り、戦の頭が二十五秒呼ばれず立った（138〜163秒）→ 段の行き先が三十m より遠い間は首へ歩かない（bot の手だけ・?k1225nw=0 で前）
if (!/[?&]k1225nw=0\b/.test(globalThis.location?.search || '')) k02_kawada.botNoHeadWalk = (b) => {
  const C = b.flags.dp?.on && b.flags.dp.cur, tg = C && (C.goal || C.at), P = b.player?.u?.pos;
  return !!(tg && P && Math.hypot(tg.x - P.x, tg.z - P.z) > 30);
};
if (!/[?&]k1224nh2=0\b/.test(globalThis.location?.search || '')) k02_kawada.botNoHeadHold = (b) => {
  const j = b._k780j, g = j && !j.done && j.wave?.g, P = b.player?.u?.pos;
  if (!g || !P) return false;
  for (const o of g.units) if (o.alive && !o.fleeing && !o.downed && Math.abs(o.pos.x - P.x) < 18 && Math.abs(o.pos.z - P.z) < 18) return true;
  return false;
};
// 12/24 06:40 UTC クラウド（持ち主 k02・act bot --mobile 描かず 0622 の 190秒 ★ HUD の札の重なり：行き先の札 .gs-tag と小さな地図 #jk-map・874×402 で四回）：
//   真田丸・山中城と同じ手で、札が地図に掛かる間だけ札を隠す（ピンの▼は残す・半秒に一度の比べだけ・?k1224gs=0 で前）
if (typeof document !== 'undefined' && !/[?&]k1224gs=0\b/.test(globalThis.location?.search || '')) {
  const u0 = k02_kawada.update;
  k02_kawada.update = function (rt, dt) {
    const r = u0 ? u0.call(this, rt, dt) : undefined;
    if ((rt._k02gsT = (rt._k02gsT || 0) - dt) <= 0) {
      rt._k02gsT = 0.5;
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
    return r;
  };
}
// 12/24 21:10 UTC クラウド（持ち主 k02・17:25 の【未・次の手】②米野の段の本人の討ちの揺れ）：act bot --mobile 1716 の足跡で、本人が村の前に着いた後の五十秒、
//   百々の旗本四人と飯沼の手三〜七人が本人の二〜七m にいて命百のまま、bot は囲まれ（mobbed）の避けを続けて一人も討たなかった（実の人は斬れる所）。
//   関ヶ原⑩（k1223ms）と同じ共通の口で、米野の段で本人が村の六十m 内・命六割より上・息三割より上の間は、囲まれていても目の前の一人を突く（bot の手だけ・?k1224ms=0 で前）
if (!/[?&]k1224ms=0\b/.test(globalThis.location?.search || '')) k02_kawada.botMobStrike = (b) => {
  const F = b.flags, P = b.player?.u?.pos;
  if (!F || !P || !F.dp || F.dp.i !== 4 || F.yonenoBroke) return false;
  return Math.hypot(P.x - YONENO.x, P.z - YONENO.z) < 60 && b.player.sta >= b.player.maxSta * 0.3;
};
// 12/24 21:50 UTC クラウド（持ち主 k02・21:45 の【未・次の手】）：act bot 2117 の足跡で、米野の段の初め 187〜206秒、本人は村の手前で鉄砲に持ち替え（playbot rangedHabit）
//   速0 のまま二十秒立ち、任務の印の米野村へ寄らなかった。段の任務（depth）が続く間は bot は持ち替えず槍のまま印へ歩く（bot の手だけ・?k1224nr=0 で前）
if (!/[?&]k1224nr=0\b/.test(globalThis.location?.search || '')) k02_kawada.botNoRanged = (b) => !!(b.flags?.dp && b.flags.dp.on);
// 12/27 11:50 UTC クラウド（持ち主 k02・K658・K804 十二〜十八分）：act bot --mobile 描かず speed4 1143 の三本のうち一本が
//   逆寄せの一波目 555秒に本人の命が二割二分を割り『退』で締まり、戦が九分十六秒で終わった（下限二割で倒れないのに締めが先に掛かる）。
//   道明寺・今福・木津川口・鳶ヶ巣・稲生と同じ共通の口 k780Stay＝十二分までは『退』で締めない（波の数・強さ・刻・兵の出し入れは同じ）。
//   関所待ちの枝 claude/k02-kawada-1227hd の k1227st2 と同じ一行（この戦のファイルだけで兵の出し入れに触らないので main へ直に）。紙 docs/specs/k02_stay_1227.md・?k1227st2=0 で前
if (!/[?&]k1227st2=0(&|$)/.test(globalThis.location?.search || '')) k02_kawada.k780Stay = true;
// 12/28 12:15 UTC クラウド（持ち主 k02・11:40 の行の【次の手】物差し③⑥：米野と砦の段の野で画面の内に味方が写らない）：
//   根＝組の持ち場は本人の歩く向きの後ろ七m（player_command.js updateSquad の back）で、視点（四〜五m 後ろ）より後ろ＝写真の前に来ない。
//   共通の口 g.followBack（雑賀と同じ・戦の定義が置いた組だけ）で、米野（段の i=4）と砦（i=6）の段の間、本人の二十五m 内に敵が居ない時だけ
//   徒の組の持ち場を本人の前一m に置く（敵が二十五m 内に来たら元の後ろ七m へ戻す。兵の数・強さ・出し入れ・描く物は同じ・?k1228ff=0 で前）。紙 docs/specs/k02_frontslot_1228.md
// 12:35 UTC 前後の画面の内の数で良くならなかった（下の紙）ので既定は切・?k1228ff=1 で入れる
if (/[?&]k1228ff=1\b/.test(globalThis.location?.search || '')) {
  const u0 = k02_kawada.update;
  k02_kawada.update = function (rt, dt) {
    const r = u0 ? u0.call(this, rt, dt) : undefined;
    if ((rt._k02ffT = (rt._k02ffT || 0) - dt) <= 0) {
      rt._k02ffT = 0.5;
      const D = rt.flags?.dp, pu = rt.player?.u;
      const on = !!(D?.on && (D.i === 4 || D.i === 6) && pu?.alive && !(D.i === 6 && inFort(pu.pos)) && !rt.army?.nearestEnemy?.(pu, 25));
      for (const g of rt.squadGroups || []) {
        if (g.kind === 'bow' || g.kind === 'gun' || g.kind === 'cavalry') continue;
        if (on && g.order === 'follow') { if (!g._k02ff) { g._k02ff = true; g._k02ffB = g.followBack; } g.followBack = -1; }
        else if (g._k02ff) { g._k02ff = false; g.followBack = g._k02ffB; }
      }
    }
    return r;
  };
}
