// 01/01 K1832 ④ 前の戦に勝った人にだけ始めの台詞を替える（docs/specs/k1832_noda_0101.md）
import { maeKatta } from './cleared.js';
import { rosterPlan } from './jinkei_roster.js';
// ======================================================================
// 織田家編　第二次木津川口の戦い（天正六年十一月六日）
// 石山本願寺へ海から兵糧を運ぶ毛利の水軍に、二年前、織田の水軍は焙烙火矢で焼かれて大敗した。
// 信長は九鬼嘉隆に、鉄の板で覆った大きな安宅船（鉄甲船）を造らせた。天正六年十一月、六艘の大船は木津川口で毛利の船団を迎え、
// 大鉄砲（大筒）で打ち払って退けた。
// 自分は九鬼嘉隆の船の持ち場を守る。包囲→消火→甲板防衛→近距離の大将船へ一斉射→退く船団。
// 大将船への砲撃が史実の芯。消火・乗り込み・荷駄船の個別阻止は遊びの補完。
// 向き：毛利は南西から北東へ。六艘の九鬼船団は河口の沖。東が大坂、北東が本願寺。
// ======================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tawara, solidSeg, solidRect } from './props.js';
import { INTERIOR_WALLS } from './shironaka.js';
import { flagTexture } from './textures.js';
import { RANKS } from './state.js';
import { sfx } from './audio.js';
import { enemyGroup, allyGroup, nm } from './bhelp.js';
import { dress, gone } from './b_inabayama.js';
import { battleEvent, EVENT_VOLLEY, EVENT_FIRE_START, EVENT_UNIT_BREAK, EVENT_RETREAT } from './battle_events.js';
import { addDeck, addLadder, FL } from './floors.js';
import { addInterior } from './naka.js';
import { S } from './settings.js';
import { DEATH_END } from './units.js';
import { WIND_STATE } from './world.js';
import { goalsTick } from './hud_goals.js';
import { markedEnemy } from './mission_pin_target.js';
// 15分の段（kaito 11/8 夜・docs/oda15_plan_1108.md の 25）：段の中身は kizugawa/ に一段一ファイル
import * as KZ_OPEN from './kizugawa/kaimaku.js';
import * as KZ_HOU from './kizugawa/hougeki.js';
import { KZ_AIM, aimInit, aimHold, aimPress, aimTick, arcPoint, flightTime, boatAt, AIM_RELOAD, sinkCrew, swimTick } from './kizugawa/nerai.js';   // 12/26 kaito：本人が自分で狙って撃つ大筒（?try=1・?kzaim=0 で前）
import * as KZ_HYORO from './kizugawa/hyorobune.js';
import * as KZ_YOIN from './kizugawa/yoin.js';
import * as KZ_NORI from './kizugawa/norikomi.js';
import { JIKAN } from './k780_jikan.js';
import { isEn, addEn } from './i18n.js';
import { MEM_BUDGET } from './device_tier.js';   // K564 記憶の予算
import { isTouch as KZ_TOUCH } from './touch.js';
import { uttaCannon, uttaCannonHit, uttaSpot } from './k1889_utta.js';   // K1889 撃った先のアップ
import './k1889_norite.js';
import { uttaOn } from './k1889_utta.js';
import { fune3dGeo } from './fune3d.js';   // 12/25 Blender で作った船の形（?fune3d=1）
const F08_PERCH = (() => { const m = typeof location !== 'undefined' && /[?&]f08perch=([012])(&|$)/.exec(location.search); return !m || m[1] === '1' ? 'soft' : m[1] === '2'; })();   // 12/12 司令塔の判断：既定＝soft（入り）・=0 で前・=2 で 12/12 以前の束の形   // 12/12 F08：舟の兵の束（下の shipCrew）
const K1211K = typeof location === 'undefined' || !/[?&]k1211k=0(&|$)/.test(location.search);   // 12/11 kaito_play_1211（湧く味方・乗り込みの先手）。?k1211k=0 で前
// 11/22 クラウド 木津川口の持ち主（K564 iPhone12 級の落ち）：記憶4GB の見なし（?mem=4・携帯・描かず）で本物の兵が 540〜625 人（予算 205）。
//   内訳は沖の供船五艘の乗り手 415 人（一艘 80）と毛利の船団。記憶6GB 以下の携帯でだけ、乗り込みに出ない沖の舟の乗り手を少なく乗せる
//   （供船 80→8・関船 48→12・遠い小早 30→8・見張りの小早 24→12。舟の置きの水主・櫂・船の数は同じ）。乗り込む小早・甲板・本人の周りは変えない。記憶の多い端末とパソコンは今まで通り
// 11/22 12:55 クラウド 木津川口の持ち主（K564 iPhone 高）：記憶8GB の iPhone（16 Pro 等・予算なし）は沖の乗り手が残り本物の兵 566 人。
//   act bot --mobile（描かず・高）で ?mem=8 は 1コマ13.8ms（upd 12.7）・?mem=6 は 9.3ms（upd 8.6）。指の端末（携帯・タブレット）は記憶に関わらず少なく乗せる。記憶の多いパソコンは今まで通り
// 12/28 T12（?k1226tf=1）：甲板の味方 33 人は三百秒で半分・鉄砲衆は 185 秒で 0 人になり、船倉から上げた四人組もすぐ崩れて消えた（旗なしも同じ）。
//   逃げ場の無い大将船の味方は崩れさせず（九鬼の手 F.kuki.noRout と同じ）、本人でない者から受ける傷を三割五分に（長篠城の守りと同じ takeNonPlayer）。人数・敵の強さ・本人が受ける傷は同じ
function kzDeckHold(rt) {
  const F = rt.flags; if (F._kzHoldT > rt.t) return; F._kzHoldT = rt.t + 1;
  for (const g of [F.teppo, F.crewG, F.stern, F.gunners, F.kuki]) { if (!g) continue; if (!g.routed) g.noRout = true; for (const u of g.units) if (u.alive && u !== F.kukiU && u.takeNonPlayer == null) u.takeNonPlayer = 0.35; }
}
const K1226TF = typeof location !== 'undefined' && /[?&]t12fune=1(&|$)/.test(location.search);   // 12/28 T12：手前の舟から乗せる。12/29 司令塔（重さが最優先）：既定は切・?t12fune=1 で入（三角 53.4→63.2 万で重さの帳を越えた。上限の内に下げる手が付いたら既定へ）
const KZ_LEAN = !!KZ_TOUCH || !!MEM_BUDGET.real;
// 12/04 クラウドさ（youken G1「全戦を天王寺の濃さに」の残り）：携帯の見なしで本物の兵の山 167（天王寺の物差し 233 に届かず）。
//   記憶の予算のある端末（4GB・6GB）は今まで通り少なく、記憶の多い指の端末だけ沖の舟の乗り手を少し戻す（供船 8→16・関船 12→16・小早 8→10・見張り 12→16）
const KZ_LN = (lean, more) => (MEM_BUDGET.real ? lean : more);
// K516 英語版：英語の時だけ木津川口の字の表を読む（日本語の時は読まない・重さ0）。クラウド 木津川口の持ち主 11/21
if (isEn()) import('./i18n_kizugawa.js').then((m) => addEn(m.default)).catch(() => {});
// 足軽大将候補より上（信長で遊ぶ時は除く）：任務の文を「一手を預かる」者の役目に
// 11/18 K363 cloud-14：船の持ち場（決まった点の並び）を、他の隊と同じ slotPos(i, n, out) の形で返す。
//   前は点の物そのもの（数を超えると undefined）を返し、戦の中の「直前から再開」で巻き戻した兵の番号が並びを超えて落ちた（units.js の遠景の歩み）。
//   遠景の歩みは返した点に足し込むので、写しを返して並びを汚さない
const postOf = (posts) => (i, n, out) => { const p = posts[((Math.max(0, i | 0) % posts.length) + posts.length) % posts.length]; out = out || {}; out.x = p.x; out.z = p.z; return out; };
const HI = (rt) => !rt.G.lord && (rt.G.rank || 0) >= 3;

// 船体は舳先を含め約32m×11m。歩く甲板も同じ幅にする。水面は0。
const DECK = { x0: -5.5, x1: 5.5, z0: -13, z1: 13, y: 2.3 };
// 南の乗り口は屋形の脇。中央へ着けると屋形の床下へ上がってしまう。
const SOUTH_X = 3.8;
const HELM = { x: -3.9, z: 11.6 };   // 11/14 K143：舵の持ち場（艫の西の隅・屋形の外）
const CABIN = { x0: -2.475, x1: 2.475, z0: 5.5, z1: 12.5 };
// 12/13 kaito「木津川の海戦でもっと大砲打てるように・打ちやすく」「自分の船も動くように」（?k1213kz=0 で前）：
//   本人の大筒は 玉込め 三十→十秒・長押し 一・二→〇・四秒・届く間合い 五十五→八十五歩・甲板に敵がいても本人は撃てる・大将船の横腹の待ち 0.4→0.2。
//   大筒衆の援護の一斉射は前のまま（三十秒・五十五歩。戦の長さと段は変えない）。自船は 一秒 〇・四→一・〇歩で進み、舵の効きも 0.12→0.2。
const K1213KZ = typeof location === 'undefined' || !/[?&]k1213kz=0\b/.test(location.search);
const _kzV = new THREE.Vector3();
// 12/26：沈む舟から海へ落ちる本物の毛利の兵（舟の乗り手と同じ姿・戦わない・泳いで沈んだら外す）
const kzSwimSpawn = (rt, n, x, z) => enemyGroup(rt, { name: '海に落ちた毛利勢', faction: 'mori', fixed: true, fullStrength: true, noGuard: true, noRout: true, anchor: { x, z }, order: 'hold', width: 2, spacing: 0.8, seekRange: 0, aggro: 0, morale: 80 }, dress([{ type: 'ashigaru', n, o: { spear: 'su' } }], MORI)).units;
const KZ_RANGE = K1213KZ ? 85 : 55, KZ_RELOAD = K1213KZ ? 10 : 30, KZ_HOLD = K1213KZ ? 0.4 : 1.2;
// 12/13 kaito「大砲の近くに行っても打つボタンが出ないことが多々ある」：撃つ札は①④⑤の荷船の段だけ・④は真ん中の一門だけ・②③は札ごと消していた。
//   → 法螺貝の後は締めまで、三門とも近づけば（三・四m）必ず撃つ札を出し、筒先に寄る船があればどの段でも撃てる（?k1213kz=0 で前）。大将船と兵糧船はその段だけ。
const KZ_ANY = K1213KZ;
const KZ_BTN_R = KZ_ANY ? 3.4 : 2.6;
const kzBtnOn = (F) => F.step >= 1 && F.step <= 6 && !F.ending && !F.kzYoin;
function kzGunButtons(rt, self) {
  const F = rt.flags;
  if (!KZ_ANY || !F.guns || !kzBtnOn(F) || rt.over) return;
  for (let i = 0; i < 3; i++) {
    const c = F.guns[i];
    if (c.interact && rt.interacts.includes(c.interact)) { c.interact.r = KZ_BTN_R; continue; }
    rt.addInteract('g' + i, { x: c.x + 1.6, z: c.z }, '大筒を撃つ', () => self.fire(rt, i), { r: KZ_BTN_R, hold: KZ_HOLD });
    c.interact = rt.interacts[rt.interacts.length - 1];
  }
}
const kzRange = (playerShot = true) => (playerShot ? KZ_RANGE : 55);
const CANNONS = [{ x: -4.6, z: -8 }, { x: -4.6, z: 0 }, { x: -4.6, z: 8 }];   // 西の舷の大筒

// 屋形の格子を視線が抜けても、壁の向こうまで肩越しの視点を引かない。
// 外から見る時だけ囲いの手前で止める。矢倉の中では実際の柱・壁の判定を使う。
function cabinCameraFraction(from, to) {
  if (from.x >= CABIN.x0 && from.x <= CABIN.x1 && from.z >= CABIN.z0 && from.z <= CABIN.z1 &&
      from.y >= DECK.y && from.y <= YAG_Y + 2.7) return null;
  let enter = 0, exit = 1;
  for (let axis = 0; axis < 3; axis++) {
    const p = axis === 0 ? from.x : axis === 1 ? from.y : from.z;
    const v = (axis === 0 ? to.x : axis === 1 ? to.y : to.z) - p;
    // 板壁だけでなく張り出す床・軒まで避け、近い面で画面を塞がない余白も取る。
    let low = axis === 0 ? -3.55 : axis === 1 ? DECK.y : 4.45;
    let high = axis === 0 ? 3.55 : axis === 1 ? YAG_Y + 4.1 : 13.55;
    // 通路に立つ人の目が余白の内側にある時は、余白だけを狭める。
    // 出発点で衝突すると割合が零になり、補正のたびに視点が体へ戻ってしまう。
    if (axis !== 1) {
      const wallLow = axis === 0 ? CABIN.x0 : CABIN.z0;
      const wallHigh = axis === 0 ? CABIN.x1 : CABIN.z1;
      if (p < wallLow) low = Math.max(low, (p + wallLow) / 2);
      else if (p > wallHigh) high = Math.min(high, (p + wallHigh) / 2);
    }
    if (Math.abs(v) < 0.00001) { if (p < low || p > high) return null; }
    else {
      const a = (low - p) / v, b = (high - p) / v;
      enter = Math.max(enter, Math.min(a, b)); exit = Math.min(exit, Math.max(a, b));
    }
    if (enter > exit) return null;
  }
  return enter;
}

// 視点が本人と屋形の板壁の間にあって、板壁の手前（余白の内）に居るか。壁は視点の後ろなので画面に入らない。
function kzBackOnCabin(u, p) {
  if (u.y > DECK.y + 0.5) return false;
  if (u.z <= 5.2) return p.z >= u.z && p.z <= 5.01 && p.z > 4.4;
  const ax = Math.abs(p.x);
  return p.x * u.x > 0 && ax >= 3.04 && ax < 3.56 && ax <= Math.abs(u.x) && p.z > 4.45 && p.z < 13.55;
}

// 帆柱は細い面の検査待ちでも避ける。肩越しの画面に入る太さまで余白を取る。
// 柱に近い人から外へ引く時は、出発点を囲わないよう余白を狭める。
function mastCameraFraction(from, to) {
  const x = from.x, z = from.z - (DECK.z0 + 11);
  const dx = to.x - from.x, dz = to.z - from.z;
  const length2 = dx * dx + dz * dz;
  if (length2 < 0.000001) return null;
  const radius = Math.min(0.8, Math.hypot(x, z) * 0.5);
  const b = x * dx + z * dz, c = x * x + z * z - radius * radius;
  const disc = b * b - length2 * c;
  if (disc <= 0) return null;
  const hit = (-b - Math.sqrt(disc)) / length2;
  if (hit < 0 || hit > 1) return null;
  const y = from.y + (to.y - from.y) * hit;
  return y >= 0 && y <= 13.2 ? hit : null;
}

// 12/24 K1224KZC（第二次木津川口 12/24 19:18 の【未】②「620秒 白い布が画面の左半分をふさぐ」）：
//   総矢倉の脇・舳先寄りの最後の構図（本人の三m 後ろ・頭の上）は、狭い甲板で視点の一m 内や視点→本人の頭の線の上に
//   味方の兵が立つと、その背の指物（白い布）が目の前一m で画面の半分を塞いだ。旗は消さず細くもせず（K1222FLAG）、
//   視点の方を兵の居ない所へ半歩ずらす。候補は五つだけ・甲板の兵だけを数える（毎コマ物を作らない）。?k1224kzc=0 で前。
const K1224KZC = !/[?&]k1224kzc=0(&|$)/.test(globalThis.location?.search || '');
// 12/27 クラウド 木津川口の一時間の持ち主（17946 の未：屋形の東の脇で視点が本人の頭の中へ）。?k1227kzch=0 で前
const K1227KZCH = !/[?&]k1227kzch=0(&|$)/.test(globalThis.location?.search || '');
const K1228KZWV = !/[?&]k1228kzwv=0(&|$)/.test(globalThis.location?.search || '');
const KZC_TRY = [[0, 0], [0, 0.8], [-0.55, 0], [0.55, 0.6], [0, -0.8], [-0.55, 0.9]];
function kzCamCrowded(rt, cx, cy, cz, eye) {
  const me = rt.player.u, vx = eye.x - cx, vy = eye.y - cy, vz = eye.z - cz, l2 = vx * vx + vy * vy + vz * vz || 1;
  for (const o of rt.army.units) {
    if (o === me || !o.alive || o.gone || o.shipBoat || Math.abs(o.pos.y - DECK.y) > 0.6) continue;
    const dx = o.pos.x - cx, dz = o.pos.z - cz;
    if (dx * dx + dz * dz > 25) continue;
    if (dx * dx + dz * dz < 1.3 * 1.3) return true;
    // 指物の高さ（足元から二〜三・五m）で視点→頭の線に〇・六m より寄る兵
    const t = (dx * vx + (o.pos.y + 2.6 - cy) * vy + dz * vz) / l2;
    if (t <= 0 || t >= 0.85) continue;
    const ex = o.pos.x - (cx + vx * t), ez = o.pos.z - (cz + vz * t);
    if (ex * ex + ez * ez < 0.36) return true;
  }
  return false;
}
const K1225KZQ = !/[?&]k1225kzq=0(&|$)/.test(globalThis.location?.search || '');
const KZQ_EYE = { x: 0, y: 0, z: 0 };
function kzCamAvoidCrowd(rt, p, eye, sd) {
  const x0 = p.x, z0 = p.z;
  for (const [ox, oz] of KZC_TRY) {
    const x = x0 + sd * ox, z = z0 + oz;
    if (z < DECK.z0 + 0.4 || z > DECK.z1 - 0.4) continue;
    if (!kzCamCrowded(rt, x, p.y, z, eye)) { p.x = x; p.z = z; if (ox || oz) kizugawa.clampCamera(rt, p); return; }
  }
}

// 舷と屋形に挟まれたら、頭上ではなく通路の空いた側へ視点を引く。
// 八方向を二つの距離で調べる。検査用の入れ物は準備時に作って使い回す。
function deckShoulderCamera(rt, pos, eye, probe) {
  const u = rt.player.u;
  if (Math.hypot(pos.x - u.pos.x, pos.z - u.pos.z) >= 2.8) return false;
  // 総矢倉の前の端で寄せた視点（frameCamera）は、ここで壁ぞいの三歩後ろへ戻さない。
  if (rt.flags.wallFrameAt === rt.t && Math.hypot(pos.x - u.pos.x, pos.z - u.pos.z) >= 1.2) return false;
  const angle = Math.atan2(pos.x - u.pos.x, pos.z - u.pos.z);
  let best = -Infinity, bx = pos.x, bz = pos.z;
  for (let i = 0; i < 16; i++) {
    const a = angle + (i % 8) * Math.PI / 4, dx = Math.sin(a), dz = Math.cos(a);
    // 屋形脇で顔だけが大きくならないよう、通路に沿って足元まで収まる距離を取る。
    const distance = i < 8 ? 3.8 : 3;
    probe.set(u.pos.x + dx * distance, eye.y + 0.85, u.pos.z + dz * distance);
    if (probe.x < DECK.x0 + 0.4 || probe.x > DECK.x1 - 0.4 ||
        probe.z < DECK.z0 + 0.4 || probe.z > DECK.z1 - 0.4 ||
        rt.world.cameraBlockFraction(eye, probe) !== null) continue;
    const score = Math.cos(a - angle) + (distance - 3) * 0.25 - 0.05 * (dx * Math.sin(u.heading) + dz * Math.cos(u.heading));
    if (score > best) { best = score; bx = probe.x; bz = probe.z; }
  }
  if (best === -Infinity) return false;
  pos.set(bx, eye.y + 0.85, bz);
  return true;
}

// 下の甲板では、屋形の板壁を挟む相手へ槍を振らない。
// 上甲板と小舟の乗員は元の高さの判定に任せる。
function cabinDeckBlocked(from, to) {
  if (Math.abs((from.y ?? DECK.y) - DECK.y) > 0.5 ||
      Math.abs((to.y ?? DECK.y) - DECK.y) > 0.5) return false;
  let enter = 0, exit = 1;
  for (let axis = 0; axis < 2; axis++) {
    const p = axis === 0 ? from.x : from.z;
    const v = (axis === 0 ? to.x : to.z) - p;
    const low = axis === 0 ? CABIN.x0 : CABIN.z0;
    const high = axis === 0 ? CABIN.x1 : CABIN.z1;
    if (Math.abs(v) < 0.00001) { if (p < low || p > high) return false; }
    else {
      const a = (low - p) / v, b = (high - p) / v;
      enter = Math.max(enter, Math.min(a, b)); exit = Math.min(exit, Math.max(a, b));
    }
    if (enter > exit) return false;
  }
  return exit > 0 && enter < 1;
}

// 足元の通行判定より高い屋形の板壁も、頭上の所属印から透視させない。
// 高さを含む線分だけで調べ、見通しの検査用に物を作らない。
function cabinSightBlocked(from, to, ay, by) {
  // 上甲板の中で互いに見える兵まで、囲いの体積だけで隠さない。
  if (from.x > CABIN.x0 && from.x < CABIN.x1 && from.z > CABIN.z0 && from.z < CABIN.z1 &&
      to.x > CABIN.x0 && to.x < CABIN.x1 && to.z > CABIN.z0 && to.z < CABIN.z1 &&
      ay > YAG_Y && by > YAG_Y) return false;
  let enter = 0.001, exit = 0.999;
  for (let axis = 0; axis < 3; axis++) {
    const p = axis === 0 ? from.x : axis === 1 ? ay : from.z;
    const v = (axis === 0 ? to.x : axis === 1 ? by : to.z) - p;
    const low = axis === 0 ? CABIN.x0 : axis === 1 ? DECK.y : CABIN.z0;
    const high = axis === 0 ? CABIN.x1 : axis === 1 ? YAG_Y + 2.6 : CABIN.z1;
    if (Math.abs(v) < 0.00001) { if (p < low || p > high) return false; }
    else {
      const a = (low - p) / v, b = (high - p) / v;
      enter = Math.max(enter, Math.min(a, b)); exit = Math.min(exit, Math.max(a, b));
    }
    if (enter > exit) return false;
  }
  return true;
}

// 甲板へ来る敵と接舷中の後続、退く船団を見張る間は、持ち場の任務を優先する。
function boardingThreat(rt) {
  if (rt.flags.step === 3 || rt.flags.step === 5) return true;
  for (const u of deckFoes(rt)) if (deckEnemy(u) || u.team === 1 && u.alive && !u.fleeing && !u.woundOut && u.shipTransit?.active) return true;
  for (const b of rt.flags.boats || []) if (b.alive && b.exit && !b.damageStage && !b.withdrawing && b.remaining > 0) return true;
  return false;
}

// 甲板の端は斜面ではない。深手の兵も含め、船内で倒れた体を板床へ沿わせる。
function deckFall(rt, u) {
  const D = u.death;
  if (!D || u.mounted || u.shipBoat || u.shipTransit?.active || Math.abs(u.pos.y - DECK.y) >= 0.4 ||
      u.pos.x < DECK.x0 || u.pos.x > DECK.x1 || u.pos.z < DECK.z0 || u.pos.z > DECK.z1) return;
  D.floor = true; D.roll = null;
  u.corpseLift = 0.28;
  // 骨の手足も同じ板床を見る。舷の外の海底へ沿わせない。
  u.corpseFloorY = DECK.y;
  if (D.deckPlaced || D.aid) return;
  D.deckPlaced = true;
  // 受けた勢いを残し、足元の半歩だけを探す。空いた所へ一メートルも滑らせない。
  const q = rt.flags.deckFallPoint;
  const impulseX = D.sx || 0, impulseZ = D.sz || 0, length = Math.hypot(impulseX, impulseZ);
  const scale = length > 0.45 ? 0.45 / length : 1;
  // 足元だけでなく、寝た胴の中央も台から離す。倒れる向きは共通の動きとそろえる。
  const heading = u.heading + (D.tw || 0);
  const forward = D.kind === 'forward' || D.kind === 'crumple' && D.fwd;
  const backward = D.kind === 'back';
  const bodyX = forward || backward ? Math.sin(heading) * (forward ? -0.85 : 0.85) : Math.cos(heading) * (D.side || 1) * 0.85;
  const bodyZ = forward || backward ? Math.cos(heading) * (forward ? -0.85 : 0.85) : -Math.sin(heading) * (D.side || 1) * 0.85;
  let best = -1, sx = 0, sz = 0;
  for (let i = 0; i < 10; i++) {
    const a = u.id * 2.39996 + i * 2.39996, r = i < 2 ? 0 : 0.45;
    const dx = i === 0 ? impulseX * scale : Math.sin(a) * r, dz = i === 0 ? impulseZ * scale : Math.cos(a) * r;
    if (dx * impulseX + dz * impulseZ < -0.01) continue;
    q.x = u.pos.x + dx; q.z = u.pos.z + dz;
    if (q.x < DECK.x0 + 0.8 || q.x > DECK.x1 - 0.8 || q.z < DECK.z0 + 1 || q.z > DECK.z1 - 1 ||
        q.z > 4.8 && Math.abs(q.x) < 3.3 || rt.army.wallBetween(u.pos, -1, q)) continue;
    let onGun = false;
    for (const c of CANNONS) if (Math.abs(q.x + bodyX - (c.x - 0.575)) < 1.2 && Math.abs(q.z + bodyZ - c.z) < 0.7) { onGun = true; break; }
    if (onGun) continue;
    // 水桶は床ではない。足元と寝た胴の間も調べ、桶の下へ体を差し込まない。
    let onBucket = false;
    const bodyLength2 = bodyX * bodyX + bodyZ * bodyZ;
    for (const water of WATER) {
      const along = Math.max(0, Math.min(1, ((water.x - q.x) * bodyX + (water.z - q.z) * bodyZ) / Math.max(0.001, bodyLength2)));
      if (Math.hypot(q.x + bodyX * along - water.x, q.z + bodyZ * along - water.z) < 0.65) { onBucket = true; break; }
    }
    if (onBucket) continue;
    let gap = 4;
    for (const d of rt.army.dead) {
      if (d === u || d.gone || Math.abs(d.pos.y - DECK.y) > 0.4) continue;
      gap = Math.min(gap, (q.x - d.pos.x - (d.death?.sx || 0)) ** 2 + (q.z - d.pos.z - (d.death?.sz || 0)) ** 2);
    }
    if (gap > best) { best = gap; sx = dx; sz = dz; }
    if (gap >= 1.1 ** 2) break;
  }
  D.sx = sx; D.sz = sz;
}

// 舟の傾きも足元へ反映する。生きた兵と亡骸で同じ入れ物を使い回す。
const shipFloorPoint = new THREE.Vector3();
// 舟ごとに回転行列を使い回し、同じ舟の全乗員で四元数の展開を繰り返さない。
function shipFloor(b, local) {
  const r = b.m.rotation, c = b._kzRot || (b._kzRot = { x: NaN, y: 0, z: 0, m: new THREE.Matrix4() });
  if (c.x !== r.x || c.y !== r.y || c.z !== r.z) { c.x = r.x; c.y = r.y; c.z = r.z; c.m.makeRotationFromEuler(r); }
  const e = c.m.elements, p = b.m.position, x = local.x, y = b.deckY, z = local.z;
  return shipFloorPoint.set(e[0] * x + e[4] * y + e[8] * z + p.x,
    e[1] * x + e[5] * y + e[9] * z + p.y, e[2] * x + e[6] * y + e[10] * z + p.z);
}

// 舟で倒れた兵も舟の床へ残す。生きた乗員だけ追従させると、退く舟の跡に体が浮く。
function shipFall(u, time) {
  const b = u.shipBoat, D = u.death;
  const tr = u.shipTransit;
  if (u.alive || u.gone || !D || u.seaRemains) return;
  // 飛び移る途中や、舷の外へ押された直後に倒れた兵も水面まで落とす。
  // 生きた兵だけの落水判定では、同じコマで討たれた体が甲板の高さへ残る。
  const offDeck = !b && (u.pos.x < DECK.x0 || u.pos.x > DECK.x1 || u.pos.z < DECK.z0 || u.pos.z > DECK.z1);
  if (tr?.active || offDeck && u.pos.y > 0) {
    if (D.shipDropAt === undefined) { D.shipDropAt = time; D.shipDropY = u.pos.y; }
    const floor = u.pos.x >= DECK.x0 && u.pos.x <= DECK.x1 && u.pos.z >= DECK.z0 && u.pos.z <= DECK.z1 ? DECK.y : 0;
    const y = Math.max(floor, D.shipDropY - 4.9 * (time - D.shipDropAt) ** 2);
    u.mesh.position.y += y - u.pos.y; u.pos.y = y;
    D.floor = true; D.roll = null; D.sx = D.sz = 0; u.corpseFloorY = y;
    if (y <= floor) { if (tr) tr.active = false; u.shipBoat = null; u.shipPost = null; u.perch = null; }
    return;
  }
  if (!b) return;
  const point = shipFloor(b, u.shipLocal);
  const x = point.x, z = point.z, y = Math.max(0, point.y);
  // 12/27 14:00 UTC クラウド 木津川口の一時間の持ち主（act bot 1350 の三本の罠：t=265 退く舟の侍が乗り口 (-3.5,1.4) で討たれ舟の床 (-10.9,1.4) へ一コマで移った・
  //   t=530 弓 (4.4,11.9)→(4.4,18.7)。どちらも渡りの無い者が舟に属したまま甲板の高さで倒れ、亡骸だけ舟の床の持ち場へ運ばれた＝本人の目の前で死体が七m 滑った）：
  //   舟に属したまま甲板の高さで、持ち場から三m より離れて倒れた者は、舟から外して甲板の亡骸（deckFall）・舷の外なら落水に任せる。?k1227kzdf=0 で前
  // 12/27 22:40 UTC クラウド 木津川口の一時間の持ち主（act bot 1417 の罠 t=315：退く舟の足軽が舷の外 (-6.0,1.8)・甲板の高さでない所で討たれ、亡骸が舟の床 (-12,1.8) へ一コマで移った＝高さの条件から漏れた）：
  //   → 12/28 00:40 main から戻した（関所の重さの測りが済むまで）。直しは枝 claude/kizu-dfh-1227 に置き、関所が通せば main へ入る
  // 12/28 09:30 UTC クラウド 木津川口の一時間の持ち主（枝 claude/kizu-dfh-1227 の直しは関所で「main に入り済み」と誤って閉じられ、どこにも残っていなかった。
  //   act bot 0818 の罠 t=298・0841-3 の t=220 でも退く舟の者が舷の外 (-6.1,1.3) で倒れ舟の床 (-12,1.3) へ一コマで移った）：
  //   大船の甲板の外（舷の外）で、舟の床の高さから〇・六m より離れて倒れた者も、舟から外して落水に任せる（舟の床の上で倒れた者は今まで通り運ぶ）。?k1228kzdh=0 で前
  if (K1227KZDF && D.shipHeading === undefined && (u.pos.x - x) ** 2 + (u.pos.z - z) ** 2 > 9 &&
      (Math.abs(u.pos.y - DECK.y) < 0.6 || K1228KZDH && Math.abs(u.pos.y - y) > 0.6 &&
        (u.pos.x < DECK.x0 || u.pos.x > DECK.x1 || u.pos.z < DECK.z0 || u.pos.z > DECK.z1))) {
    u.shipBoat = null; u.shipPost = null; u.perch = null;
    return;
  }
  // 倒れ切って骨の更新が止まった後も、固まった姿ごと運ぶ。
  u.mesh.position.x += x - u.pos.x; u.mesh.position.y += y - u.pos.y; u.mesh.position.z += z - u.pos.z;
  u.pos.set(x, y, z);
  if (D.shipHeading === undefined) D.shipHeading = u.heading - b.m.rotation.y;
  const heading = D.shipHeading + b.m.rotation.y;
  u.mesh.rotation.y += heading - u.heading; u.heading = heading;
  D.floor = true; D.roll = null; D.sx = D.sz = 0;
  u.corpseFloorY = y; u.corpseLift = 0.28;
  if (y <= 0) { u.shipBoat = null; u.shipPost = null; u.perch = null; }
}

// 波の輪と流木は初めに用意し、亡骸へ順に割り当てる。毎コマ形を作らない。
function seaRemains(rt, dt, t) {
  const F = rt.flags;
  for (const u of rt.army.dead) {
    shipFall(u, rt.t);
    deckFall(rt, u);
    // 11/19 06:45 クラウド持ち主（⑥写真 580・700秒 874×402：海の上に赤い丸と筋が浮いていた）：小早の上で討たれた者の血だまりは床の高さに置かれ、
    //   舟が漕ぎ去る・沈むと海の上に宙の赤い板だけ残った。舟が一・五m より離れたら、海へ入った亡骸の血と同じく潮へ流れて薄れる濁りに替える（大船の甲板の血は残す）
    { const o = u.stain, b = u.shipBoat; if (o?.m && !o.water && b && o.m.position.y < DECK.y - 0.5 && ((b.x - o.m.position.x) ** 2 + (b.z - o.m.position.z) ** 2 > 2.25 || b.sinkT != null)) {
      o.water = true; o.grow = false; o.dx = -0.18; o.dz = 0.081; o.op = Math.min(o.op, 0.32); o.life = o.t + 24; o.m.position.y = 0.03; u.stain = null; } }
    if (u.alive || u.gone || u.dying || u.pos.y > 0.1 || u.seaRemains || !u.mesh?.parent ||
        (u.death ? u.death.t < DEATH_END : u.deadT < 1)) continue;
    u.seaRemains = true; u.noHead = true;
    // 11/19 クラウド持ち主（⑥写真 120秒 874×402）：沈んだ小早の乗り手の下の血だまりが、海の上に平らな赤い丸のまま残り、
    //   流れる亡骸から離れて床の上の絵に見えた。海へ入った亡骸の血は、潮と同じ向きへ流れて薄れる濁り（共通の水の跡の型）に替える。
    { const o = u.stain; if (o?.m && o.m.position.y < 0.8 && !o.water) { o.water = true; o.grow = false; o.dx = -0.18; o.dz = 0.081; o.op = Math.min(o.op, 0.32); o.life = o.t + 24; o.m.position.y = 0.03; } }
    const r = F.seaRemains[F.seaRemainsNext++ % F.seaRemains.length];
    if (r.flag) { r.flag.removeFromParent(); r.flag = null; }
    r.u = u; r.x = u.pos.x; r.z = u.pos.z; r.bodyX = u.mesh.position.x; r.bodyZ = u.mesh.position.z; r.age = 0;
    r.ring.visible = r.board.visible = true;
    // 指物を亡骸から離し、流木とは別の場所で浮かせる。
    if (u.flag) { r.flag = u.flag; rt.scene.add(r.flag); u.flag = null; r.flag.visible = true; r.flag.rotation.set(-Math.PI / 2, 0, u.heading); }
  }
  for (const r of F.seaRemains) {
    if (!r.u) continue;
    r.age += dt;
    const u = r.u, wave = Math.sin(t * 1.3 + u.id) * 0.035;
    if (u.gone || !u.mesh.parent) { r.ring.visible = r.board.visible = false; if (r.flag) r.flag.visible = false; continue; }
    // 陸の倒れ方のまま水面へ載せず、胴の半分を沈める。
    const drift = Math.min(18, r.age * 0.18);
    // 流木と同じ潮で亡骸も流す。陸で倒れた時の半歩のずれは保つ。
    u.mesh.position.set(r.bodyX - drift, -0.25 + wave, r.bodyZ + drift * 0.45);
    u.pos.set(r.x - drift, 0, r.z + drift * 0.45);
    r.ring.position.set(u.mesh.position.x, 0.04 + wave * 0.3, u.mesh.position.z);
    // 落水の波紋は一度だけ広がる。亡骸の周りで白い輪を繰り返さない。
    r.ring.visible = r.age < 4;
    r.ring.scale.setScalar(S.reduceMotion ? 1 : 0.8 + Math.min(4, r.age) * 0.25);
    r.board.position.set(r.x - 1.4 - drift, 0.05 + wave, r.z + 0.9 + drift * 0.45);
    r.board.rotation.set(0.04, u.heading + t * 0.025, 0.06);
    if (r.flag) r.flag.position.set(r.x - 0.8 - drift * 0.7, 0.07 + wave, r.z - 1.3 + drift * 0.3);
  }
}
// 桶・消火・兵の行き先は、欄干の内側と屋形の両脇にそろえる。
const WATER = [{ x: -4.6, z: -8 }, { x: 4.6, z: -8 / 3 }, { x: -4.6, z: 8 / 3 }, { x: 4.6, z: 8 }];
function deckWay(u, want) {
  const q = u.deckWay || (u.deckWay = { x: 0, z: 0 });
  q.x = Math.max(-4.6, Math.min(4.6, want.x));
  q.z = Math.max(-11.8, Math.min(11.8, want.z));
  // 屋形脇の大筒は x=-3。余白へ寄せる時も行き先の舷を保つ。
  // 自分のいる側を選ぶと、東から西の大筒へ渡れなくなる。
  if (q.z > 4.8 && Math.abs(q.x) < 3.3) q.x = Math.sign(q.x || u.pos.x || 1) * 3.8;
  // 屋形の奥から反対側へ行く時は、手前へ出てから横切る。
  if (u.pos.z > 4.1 && (u.pos.x * q.x < 0 || Math.abs(q.x) < 3.3)) { q.x = (u.pos.x < 0 ? -1 : 1) * 3.8; q.z = 3.8; }
  // 大筒の持ち場 x=±3 は既に壁の外。同じ舷なら船首へ戻さない。
  else if (q.z > 4.8 && (u.pos.x * q.x < 0 || Math.abs(u.pos.x) < 2.9)) q.z = 3.8;
  // 屋形を回る補正の後で筒を避ける。屋形脇にも人一人の通り道を残す。
  if (q.x < -3.65) for (const c of CANNONS) {
    if (Math.abs(q.z - c.z) < 1.1) { q.x = -3.65; break; }
  }
  return q;
}
// 遊び手の道案内と同じ角を曲がる。行き先の入れ物は準備時に一つだけ作る。
function goDeckTo(rt, inp, x, z, stop, goTo) {
  const u = rt.player.u, goal = rt.flags.botDeckGoal;
  goal.x = x; goal.z = z;
  const q = u.pos.y > DECK.y + 0.5 ? goal : deckWay(u, goal);
  const turning = Math.abs(q.x - x) > 0.1 || Math.abs(q.z - z) > 0.1;
  goTo(rt.player, inp, q.x, q.z, turning ? 0.3 : stop);
}
// 屋形越しの直線ではなく、両脇と手前の角を通る距離を案内へ載せる。
function deckRouteDistance(u, want) {
  if (u.pos.y > DECK.y + 0.5) return Math.hypot(want.x - u.pos.x, want.z - u.pos.z);
  const q = deckWay(u, want);
  const first = Math.hypot(q.x - u.pos.x, q.z - u.pos.z);
  if (q.z === 3.8 && want.z > 4.8 && q.x * want.x < 0) {
    return first + Math.abs(want.x - q.x) + Math.abs(want.z - q.z);
  }
  return first + Math.hypot(want.x - q.x, want.z - q.z);
}
// 方角だけで壁へ進ませず、既存の道案内と同じ角を言葉でも示す。
function cannonApproachTask(rt, c) {
  const u = rt.player.u, q = u.pos.y > DECK.y + 0.5 ? c.post : deckWay(u, c.post);
  if (q.z === 3.8 && Math.hypot(q.x - c.post.x, q.z - c.post.z) > 0.1)
    return u.pos.z > 4.1 ? '屋形の脇から前へ回れ' : '屋形の前から西の大筒へ進め';
  return '西の船べりの大筒へ進め';
}
// 乗り口も大筒と同じ通路をたどる。屋形の向こうへ直進する下知にしない。
function boardingApproachTask(rt, post) {
  const u = rt.player.u, goal = rt.flags.guardPost;
  const q = u.pos.y > DECK.y + 0.5 ? goal : deckWay(u, goal);
  if (Math.hypot(q.x - goal.x, q.z - goal.z) > 0.1)
    return u.pos.z > 4.1 ? '屋形の脇から前へ回れ' : `屋形の前から${post}の乗り口へ進め`;
  return HI(rt) ? `組を率い、${post}の乗り口を守れ` : `${post}の乗り口で敵を迎えよ`;
}
// 本の足軽装束：黒・茶の漆胴、渋い赤茶の陣笠、茶の小袖（味方に青を使わない。10/29）。陣羽織は着せない。
const ODA = { flag: 'kuki', armor: 0x302923, hatColor: 0x613a2d, lace: 0x9a8b70, cloth: 0x4a3b2c, doStyle: 'okegawa', kasaDrape: true, haori: 0 };
const KZ_FLAGSHIP_AT = 320;   // ③から④（大将船）へ移ってよい戦の秒（11/28 九分→六分半→①を詰めた分で五分五十秒→18時台 五分二十秒・K652 全体723秒を十分へ寄せる）
const MORI = { flag: 'mori', armor: 0x382c25, hatColor: 0x654032, lace: 0x95836a, cloth: 0x303d49, doStyle: 'okegawa', kasaDrape: true, haori: 0 };
// この戦の知らせだけを間引く。手柄の加算は止めない。
function noticeReady(rt, text, gap = 8) {
  const times = rt.flags.noticeTimes;
  if (rt.t < (times[text] ?? -gap) + gap) return false;
  times[text] = rt.t;
  return true;
}

// 水の有無に合わせ、札と押せる操作を一緒に切り替える。
function fireTask(rt) {
  const F = rt.flags;
  // 12/05 14:40 クラウド 木津川口の持ち主（journey_trace 175秒：段の札「水桶を取り、甲板の火を消せ」が同じ秒に「船べりの水桶を取れ」へ上書きされた）：
  //   段の始まりの四秒は段の札を見せ、桶の札はその後に出す（押せる操作の切り替えはすぐ）
  //   段の札を見せる間に桶を取った時も、桶の札は四秒の後に今の様子で出す
  const wait = F.step === 2 && F.stepT != null ? 4 - (rt.t - F.stepT) : 0;
  // 12/12 物差し問1（t68）：桶を取る・掛けるで右上の札が行き来していた（273・281秒に同じ札が二度）。K1212KZ の時は段の札「水桶を取り、甲板の火を消せ」を保ち、桶の今は下の補足へ
  const fset = (tx) => K1212KZ ? rt.objProgress('main', tx) : rt.obj('main', tx, 'main');
  if (wait > 0) rt.after(wait, () => { if (F.step === 2 && F.doused < 3 && !F.ending && !rt.over) fset(F.water ? '甲板に残る火に水を掛けよ' : '船べりの水桶を取れ'); });
  else fset(F.water ? '甲板に残る火に水を掛けよ' : '船べりの水桶を取れ');
  for (const it of rt.interacts) {
    if (/^water[0-3]$/.test(it.id)) it.r = F.water ? 0 : 2.2;
    else if (/^f[0-2]$/.test(it.id)) it.r = F.water ? 2.8 : 0;
  }
  if (rt.missionGuide) rt.missionGuide.scan = 0;
}

function deckMeleeThreat(u) {
  return !u.shipBoat && !u.shipTransit?.active && !u.fleeing && !u.woundOut &&
    Math.abs(u.pos.y - DECK.y) < 1;
}

function deckPostGuard(u) {
  return !!u.shipPost && !u.shipBoat && !u.shipTransit?.active &&
    (u.shipCommander || u.group?.kzCabinGuard || u.group?.kzBoardGuard || u.team === 0 && !u.name &&
      (u.type === 'ashigaru' || u.type === 'samurai' || u.sidearm) && !u.group?.stay);
}

function deckPostEnemy(u, enemy) {
  return enemy.alive && enemy.team !== u.team && !enemy.gone && !enemy.dying &&
    deckMeleeThreat(enemy) && enemy.pos.x >= DECK.x0 && enemy.pos.x <= DECK.x1 &&
    enemy.pos.z >= DECK.z0 && enemy.pos.z <= DECK.z1 &&
    Math.hypot(enemy.pos.x - u.shipPost.x, enemy.pos.z - u.shipPost.z) <= 6;
}

// 11/21 クラウド持ち主（K564 重さ・携帯の見なし frame_prof：甲板の敵の数え直しが一コマに十回近く千八百人を回していた）：
//   甲板の敵になり得る者（毛利方で、舟に乗っていないか板を渡る途中）だけを一コマに一度並べ、甲板の数えはその表だけを回す。
//   判定（deckEnemy）は今までどおり一人ずつ見るので、同じコマの中で舟から渡り終えた者も漏らさない（渡り始めの者は次のコマから）
// 12/19 クラウド 木津川口の一時間の持ち主（K804 kaito「一戦は15分くらい」・K780：海の上では共通の逆寄せが海に湧くので止めてあり（k780NoEndWave）、
//   _f19 描かずで 571秒・act bot 673〜682秒＝十二分に届かず短かった）：余韻の前、戦の時が十二分（JIKAN.MIN）より前なら、退いた村上の小早を
//   取って返させ（殿の小早 launch rear と同じ舟と兵・一艘八人・新しく作る兵は増やさない）、西と南の乗り口へ一艘ずつ波で寄せる。
//   本人が一人でも討った波だけ数え（何もしなければ進まない）、十二分半を越えて一波以上か六波で余韻へ。その間は本人の命の下限を二割に（共通の逆寄せと同じ）。?k1219kzg=0 で前
const K1219KZG = !/[?&]k1219kzg=0(&|$)/.test(globalThis.location?.search || '');
const K1219KZS = !/[?&]k1219kzs=0(&|$)/.test(globalThis.location?.search || '');
const K1219KZP = !/[?&]k1219kzp=0(&|$)/.test(globalThis.location?.search || '');
const K1220KZM = !/[?&]k1220kzm=0(&|$)/.test(globalThis.location?.search || '');
const K1220KZV = !/[?&]k1220kzv=0(&|$)/.test(globalThis.location?.search || '');
// 12/26 22:30 UTC クラウド 木津川口の一時間の持ち主（act bot 2102：③の乗り口の段の始めに舟の毛利勢の鉄砲が横二十m から五発〔鉄砲31×5〕当て、
//   ②で討0のまま③へ入った本人が乗り口へ着く前に倒れた・今日十二本中三本）：③の始めの二十五秒だけ、舟の射手が本人を選ぶ間を四秒から八秒に（撃つ数・強さは同じ・ほかの射手は甲板の味方を撃つ）。?k1226kz3g=0 で前
const K1226KZ3G = !/[?&]k1226kz3g=0(&|$)/.test(globalThis.location?.search || '');
// 12/28 00:30 UTC クラウド 木津川口の一時間の持ち主（18331 の★★・act bot 2321〜2334 の三本に一本：③で退く本人が舟の鉄砲に十二〜二十秒の間に続けて撃たれ倒れた。
//   描かずの見張りで本人の命の減り 229 のうち舟の鉄砲が八発 147＝一発十八。前の回の「一発の重さを削る」は入れずに戻した）：
//   ③の間、本人の命が六割を切ったら、舟の射手が本人を選ぶ間を四秒から八秒に（③の始めの二十五秒と同じ手。撃つ数・強さ・ほかの射手は同じ）。?k1228kz3p=0 で前
const K1228KZ3P = !/[?&]k1228kz3p=0(&|$)/.test(globalThis.location?.search || '');
// 渡りの歩みの古い始めをずらす（syncShipCrew・18053）
const K1227KZTR = !/[?&]k1227kztr=0(&|$)/.test(globalThis.location?.search || '');
const K1227KZRW = !/[?&]k1227kzrw=0(&|$)/.test(globalThis.location?.search || '');   // 帰る渡りは秒に三・五m まで（syncShipCrew）
const K1227KZRT = !/[?&]k1227kzrt=0(&|$)/.test(globalThis.location?.search || '');
// 12/27 11:45 UTC クラウド 木津川口の一時間の持ち主（18282 の未★「兵が一息で飛んだ」・act bot 1126 の POSLOG の罠で二つ捕まえた）：
//   ①t=697 退く舟の毛利勢が帰船の歩みを始めた後に舟が乗り口を離れ、七十五秒「渡りかけ」のまま乗り口 (-4,9) に残り、舟の床 (-14,9) へ一コマで移った
//   ②t=494 舟に乗った扱いの弓が乗り口 (4,12) に立ったまま、次の置き直しで舟の床 (4,19) へ移った。
//   直し（syncShipCrew の一か所）：帰る渡りの板の手前の側を歩く間に舟が離れたら、渡りを止めて甲板で退く者に戻す（甲板の逃げる敵の扱いへ渡す・消さない）。
//   舟の持ち場から三m より離れて立つ乗り手は、板が渡っている時は板を歩いて戻す（置き直しで跳ばさない）。人数・強さ・出し入れは同じ。?k1227kzrb=0 で前
const K1227KZRB = !/[?&]k1227kzrb=0(&|$)/.test(globalThis.location?.search || '');
const K1227KZSN = !/[?&]k1227kzsn=0(&|$)/.test(globalThis.location?.search || '');   // 甲板の高さに残った乗り手は舟の床へ跳ばさず板を歩かせる（syncShipCrew）
// 12/27 02:45 UTC クラウド 木津川口の一時間の持ち主（act bot --mobile 描く 0221：②の火消しで桶を持って甲板の火〔-2,-8〕の二m 脇に四十秒立ったまま掛けられず、百五十秒で「屋形に火が回った」で負けた）：
//   根＝共通の nearestInteract（battle.js 2194）は、本人が血を流す（舟の鉄砲の傷）・倒れた味方がいる間「火」の長押しの札を退避のために外す。木津川口は fireWorkAllowed を持たず、
//   甲板で鉄砲を受け続ける②では火へ水を掛ける札が消え、退く先も無い船の上で段が負けへ流れていた。命三割以上の間は②の火（f0〜f2）へ水を掛ける札を残す（?k1227kzfw=0 で前）
const K1227KZFW = !/[?&]k1227kzfw=0(&|$)/.test(globalThis.location?.search || '');
const K1223KZY = !/[?&]k1223kzy=0(&|$)/.test(globalThis.location?.search || '');
const K0102KZGE = !/[?&]k0102kzge=0(&|$)/.test(globalThis.location?.search || '');   // 逆寄せは百八十秒で締める（kzGyakuTick）
// 1/02 14:30 UTC クラウド 木津川口の一時間の持ち主（act bot 1316・1326-2：逆寄せの間も右上の今の札が⑤「甲板を守り、西の大筒で兵糧船を止めよ」のまま、
//   行き先の▼も段の表の持ち場のままで、本人は西の大筒に立ち、取って返した小早の乗り手は味方が討って逆寄せの討ち 0。紙 docs/specs/kizugawa_gyaku_fuda_0102.md）：
//   根＝右上の一行は missionHeading（段の表）、▼は missionPin から作られ、どちらも逆寄せ（F.kzGy）を知らない。逆寄せの間（舟が来ている時）だけ、
//   一行を「取って返す村上の小早を討て」に、▼を甲板に上がった乗り手（まだ舟なら乗り口）にする。舟の数・人数・強さは同じ。?k0102kzgf=0 で前
const K0102KZGF = !/[?&]k0102kzgf=0(&|$)/.test(globalThis.location?.search || '');
const K0102KZGH = !/[?&]k0102kzgh=0(&|$)/.test(globalThis.location?.search || '');
function kzGyakuOn(rt) { const G = rt.flags.kzGy; return K0102KZGF && !!G && !G.done && !!G.boat; }
// 12/25 02:05 UTC クラウド 木津川口の一時間の持ち主（act bot --mobile 描かず 0154＝達成 662秒・十二分を割った。任務の流れで「取って返す村上の小早を討て」が
//   617秒に出て、十五秒後の 632秒に「退く毛利の船団を見送れ」＝逆寄せの小早が一艘も出せず十五秒で締めた）：K1223KZY は甲板に兵の残る舟だけ引き揚げ、
//   乗員が皆舟に乗ったまま乗り口に着けている護衛の小早は残すので、西と南の乗り口がふさがって launch が出せなかった見立て。
//   逆寄せに入ったら、乗員が舟に乗ったままの護衛の小早も引き揚げて乗り口を空ける（舟と兵は消さない・逆寄せの数・人数・強さは同じ）。?k1225kzg=0 で前
const K1225KZG = !/[?&]k1225kzg=0(&|$)/.test(globalThis.location?.search || '');
// 12/25 10:30 UTC クラウド 第二次木津川口の一時間の持ち主（K1497 kaito 12/25「走っただけでミッションクリア…１０こミッションがあるなら１０チェック」
//   「チェックマークが頻繁に現れると簡単すぎる」）：右上の段の〔済〕は本人が果たした時だけ出す。本人が果たさず味方・水夫・時で進んだ段は〔済〕を出さず次の札へ黙って替える
//   ＝①大筒（本人が小早を沈めず一人も討たない＝援護の筒と時だけ）・②火（本人が一つも消さず討たない＝水夫が消した）・④大将船（援護の筒・味方の大船が崩した）・
//   逆寄せ（本人が一人も討たず深手の退き・控えの尽き）。段の進み方・兵の数と強さ・手柄は同じ。?k1225kzx=0 で前
const K1225KZX = !/[?&]k1225kzx=0(&|$)/.test(globalThis.location?.search || '');
const K1225KZV = !/[?&]k1225kzv=0(&|$)/.test(globalThis.location?.search || '');   // 映っている逃げる敵を消さない（下の _kzFlee の所）
const K1225KZS = !/[?&]k1225kzs=0(&|$)/.test(globalThis.location?.search || '');   // 逆寄せの間は荷船の控えの残りからも出す（launch の rear の所）
function kzMark(rt, id, ok) { if (ok || !K1225KZX) rt.objDone(id); else rt.objRemove(id); }
function kzGyakuPin(rt, b) {
  const me = rt.player.u.pos;
  let best = null, d0 = Infinity;
  for (const v of b.group?.units || []) {
    if (!v.alive || v.gone || v.dying || v.fleeing || v.woundOut) continue;
    const d = (v.pos.x - me.x) ** 2 + (v.pos.z - me.z) ** 2;
    if (d < d0) { d0 = d; best = v; }
  }
  return best ? best.pos : b.landing;
}
function kzGyakuHold(rt) {
  const F = rt.flags;
  if (!K1219KZG || F.kzGy?.done) return false;
  if (!F.kzGy) {
    if (rt.t >= JIKAN.MIN || rt.over || F.ending || !rt.player.u.alive) return false;
    const u = rt.player.u;
    F.kzGy = { i: 0, n: 0, boat: null, k0: 0, ks: rt.stats?.kills || 0, t0: rt.t, s0: rt.t, next: rt.t + 5, done: false, floor0: u.hpFloor || 0 };
    u.hpFloor = Math.max(F.kzGy.floor0, 0.2);
    rt.say('九鬼嘉隆', '待て、まだ終わらぬ！　村上の小早が取って返して来るぞ！', 4.5);
    rt.obj('k780j', '取って返す村上の小早を討て', 'main');
    // 12/20 00:40 UTC クラウド 木津川口の一時間の持ち主（act bot --mobile 描かず 0025 の三本の POSLOG：逆寄せの間も⑤の「西の大筒・寄る船を狙え」の印が
    //   三つ残り、「取って返した小早」のピンと並んで本人は大筒の角 (-4,±12) に立ち、一人も討てず命二割二分で締め＝戦が 702・775秒）：
    //   兵糧船の段は済んだので、逆寄せに入ったら大筒の三つの印を外し、行き先を小早のピン一つにする。?k1220kzm=0 で前
    if (K1220KZM) for (let i = 0; i < 3; i++) rt.unmark('g' + i);
    // 12/23 23:10 UTC クラウド 木津川口の一時間の持ち主（act bot --mobile 描かず 2239・2245 の写し：逆寄せに入った時、兵糧船の段の護衛の残りが甲板に六人
    //   居たまま取って返した小早の七人が重なり、本人は命89→24 を十四秒で削られ二割二分の締め＝逆寄せの討ち取り0・戦が 644〜671秒で十二分を割った。
    //   2239 は 350〜868秒の五百秒、本人の討ち取りが28のまま）：兵糧船の段は済んだので、逆寄せに入ったら甲板に残る護衛の小早は引き揚げ、
    //   甲板の兵も歩いて舟へ戻らせる（②の火の段の抜け駆けの引き揚げと同じ手・消さない）。逆寄せの小早の数・人数・強さは同じ。?k1223kzy=0 で前
    if (K1223KZY) for (const b of F.boats || []) {
      if (!b.alive || b.big || !b.group) continue;
      const g = b.group;
      if (!g.units.some((v) => v.alive && !v.gone && !v.shipBoat && !v.name)) {
        if (K1225KZG && !b.withdrawing && !b.damageStage && !b.supply && !b.ranged) { b.remaining = 0; b.withdrawing = true; g.reserveCount = 0; g.order = 'retreat'; g.focus = null; g.dest = b.landing; }
        continue;
      }
      b.remaining = 0; b.withdrawing = true;
      g.reserveCount = 0; g.noRout = false; g.order = 'retreat'; g.focus = null; g.dest = b.landing;
      for (const v of g.units) if (v.alive && !v.gone && !v.shipBoat && !v.name) { v.fleeing = true; v.target = null; v.atk = null; v.swing = null; v.bind = null; v.aiT = 0; }
    }
  }
  return true;
}
function kzGyakuTick(rt, def) {
  const F = rt.flags, G = F.kzGy;
  if (!G || G.done || rt.over || F.ending || !rt.player.u.alive) return;
  const kills = rt.stats?.kills || 0;
  // 12/19 10:05 UTC 同じ持ち主（act bot --mobile 0956 の一本：逆寄せの 603〜641秒に鉄砲・弓・囲みで命 58→0 で倒れ〔失〕＝命の下限二割を矢と囲みが抜けた）：
  //   共通の逆寄せ（k780_jikan.js）と同じく、主の任務は果たしてあるので、本人の命が二割二分を切ったら組頭が退かせて余韻へ締める（倒れを負けにしない）。?k1219kzg2=0 で前
  if (!/[?&]k1219kzg2=0(&|$)/.test(globalThis.location?.search || '') && rt.player.u.hp <= rt.player.u.maxHp * 0.22) {
    G.done = true; rt.player.u.hpFloor = Math.max(G.floor0, 0.05);
    for (const v of G.boat?.group?.units || []) if (v.alive) { v.fleeing = true; v.target = null; v.atk = null; }
    rt.say('組頭', '深手じゃ、退け！　小早は追い払うた。', 3.5);
    if (K1219KZP) rt.unmark('kzgy');
    kzMark(rt, 'k780j', (rt.stats?.kills || 0) > (G.ks ?? 0)); def.win(rt); return;
  }
  const b = G.boat;
  if (b) {
    // 12/28 T12（?k1226tf=1）：乗員が全滅してから次の舟を呼ぶので、舟と舟の間の十〜二十秒は行き先に敵が一人も居なかった（種 11 で 60 回中 11 回）→ 残り四人になったら次の舟を漕ぎ出させる（霧の際から着くまで二十〜三十秒かかる。二人では間に合わず 304 回中 5・44 回中 4 が残った）（舟の数・人数・強さは同じ）
    let live = 0; for (const u of b.group?.units || []) if (u.alive && !u.gone && !u.dying && !u.fleeing && !u.woundOut) live++;
    live = live > (K1226TF ? 4 : 0);
    if (b.alive && !b.damageStage && !b.withdrawing && live && rt.t - G.t0 < 100 && !(K0102KZGE && kills === G.k0 && rt.t - (G.s0 ?? rt.t) > 180)) return;
    if (kills > G.k0) G.i++;
    G.boat = null; G.next = rt.t + (K1226TF ? 1 : 4); G.ok = rt.t;
    if (K1219KZP) rt.unmark('kzgy');
  }
  // 乗り口が塞がる・控えの舟が尽きて十五秒出せない時は、待たせずに余韻へ（前の通りの締め）
  // 1/02 12:15 UTC クラウド 木津川口の一時間の持ち主（act bot --mobile 描かず 1159-2 の POSLOG：逆寄せが 671〜1140秒の四百七十秒続き、本人の討ち取り 35 のまま・
  //   取って返した小早は舟に立ったまま乗り移らず〔perch 7〕、一艘百秒ごとに次の舟へ替わるだけで G.i が 0 のまま締まらず、戦が 1163秒＝十八分を越えた）：
  //   逆寄せは主の任務の後の山なので、始まって百八十秒を越えたら今の舟を区切りに締める（〔済〕は本人が討った時だけ＝kzMark の通り）。舟の乗り移らない根は次の回。?k0102kzge=0 で前
  if (G.i >= 1 && rt.t >= JIKAN.MIN + 30 || G.i >= 6 || !G.boat && rt.t - (G.ok ?? G.t0) > 15 || K0102KZGE && !G.boat && rt.t - (G.s0 ?? rt.t) > 180) {
    G.done = true; rt.player.u.hpFloor = G.floor0; kzMark(rt, 'k780j', G.i >= 1 || (rt.stats?.kills || 0) > (G.ks ?? 0)); if (K1219KZP) rt.unmark('kzgy');
    def.win(rt); return;
  }
  if (rt.t < G.next) return;
  G.next = rt.t + 2;   // 乗り口が塞がっていれば二秒おきに出し直す
  // 12/19 17:15 UTC クラウド 木津川口の一時間の持ち主（act bot --mobile 1654 の 642・698秒＝十二分を割る）：出す側（西・南）は出せた時だけ替わり、
  //   西の乗り口が⑤の舟で塞がる間は南を一度も試さず、十五秒で締めていた → 出せない時も試すごとに西と南を替える。?k1219kzs=0 で前
  if (K1219KZS && G.a != null && !G.boat) G.n++;
  G.a = 1;
  const from = G.n % 2 ? 's' : 'w';
  const nb = def.launch(rt, from, from === 'w' ? KZ_HOU.raidDock(rt, 0) : null, true);
  if (!nb) return;
  G.n++; G.a = null; G.boat = nb; G.k0 = kills; G.t0 = rt.t; G.ok = rt.t;
  // 12/19 22:55 UTC クラウド 木津川口の一時間の持ち主（act bot --mobile 描かず 2244 の POSLOG：取って返した小早が西の乗り口に着き乗員七人が残るのに、
  //   行き先のピンは兵糧船の段の「西の大筒」のまま＝本人は大筒の角 (-4,-12) で撃たれ続け、六十秒一人も討てず命二割二分で締め＝戦が 729〜749秒で終わった）：
  //   逆寄せの小早の乗員（一番近い生き残り）へピンを立てる。舟が去れば外す。?k1219kzp=0 で前
  // 上限に縛らず七人が続けて上がるので、一人の刃は大将船の段の小早と同じ浅さに（命二割二分の締めが一分で来て戦が十二分を割らぬよう）
  if (K1219KZP && nb.group) nb.group.dmgMult = 0.3;
  if (K1219KZP) rt.marker('kzgy', () => kzGyakuPin(rt, nb), '取って返した小早', { h: 2, guidePriority: 320, guideAlways: true, hideNear: 2.5 });
  rt.after(4, () => { if (rt.flags === F && F.kzGy === G && !G.done && !rt.over && rt.player.u.alive) rt.say('物見', from === 's' ? '小早が南の乗り口へ寄せるぞ！' : '小早が西の船べりへ寄せるぞ！', 3); });
}

function deckFoes(rt) {
  const F = rt.flags;
  if (F.kzDfT === rt.t && F.kzDfN === rt.army.units.length) return F.kzDf;
  const L = F.kzDf || (F.kzDf = []);
  L.length = 0;
  for (const u of rt.army.units) if (u.team === 1 && u.alive && !u.gone && (!u.shipBoat || u.shipTransit?.active)) L.push(u);
  F.kzDfT = rt.t; F.kzDfN = rt.army.units.length;
  return L;
}
// 小舟の乗員を横の位置だけで甲板の残敵に数えない。屋形の上の敵は残す。
function deckEnemy(u) {
  return u.alive && u.team === 1 && !u.gone && !u.dying && !u.fleeing && !u.woundOut &&
    !u.shipBoat && !u.shipTransit?.active && u.pos.y >= DECK.y - 0.4 &&
    u.pos.x >= DECK.x0 && u.pos.x <= DECK.x1 && u.pos.z >= DECK.z0 && u.pos.z <= DECK.z1;
}

// 深手で甲板に倒れた者は帰船できない。歩いて戻る者と、板を渡る途中の者だけ待つ。
// 舟に乗った兵まで待たず、渡り終える前に足元の舟を動かす事もしない。
function waitingForBoarders(b) {
  if (!b.group) return false;
  for (const u of b.group.units) {
    if (u.alive && !u.gone && (u.shipTransit?.active || !u.shipBoat && !u.woundOut && !u.dying)) return true;
  }
  return false;
}

// 甲板に残る敵だけを探す。屋形の裏も拾い、案内側で通れる角へ回す。
function nearestDeckObjective(rt) {
  const F = rt.flags;
  // 11/21 クラウド持ち主（K564 重さ・携帯の見なしの frame_prof で deckEnemy が一コマ3.6ms）：甲板に敵がいない時は null を覚えず、
  //   任務の札・印・案内が一コマに何度も全員を数え直していた。同じコマの「いない」も覚える
  if (F.objectiveScan === rt.t && F.objectiveEnemy === null) return null;
  if (F.objectiveScan === rt.t && F.objectiveEnemy?.alive && !F.objectiveEnemy.gone &&
      !F.objectiveEnemy.dying && !F.objectiveEnemy.fleeing && !F.objectiveEnemy.woundOut) return F.objectiveEnemy;
  let best = null, distance = Infinity;
  const me = rt.player.u.pos;
  for (const u of deckFoes(rt)) {
    if (!deckEnemy(u) || u.gone || u.dying || u.noTarget || u.invuln) continue;
    const d = (u.pos.x - me.x) ** 2 + (u.pos.z - me.z) ** 2;
    if (d < distance) { best = u; distance = d; }
  }
  F.objectiveScan = rt.t; F.objectiveEnemy = best;
  return best;
}

// 案内と構えの声は同じ敵を見る。弓・鉄砲の兵も間近なら守りを優先する。
function nearestDeckThreat(rt, u, radius) {
  rt.flags.deckThreatFrom = u;
  return rt.army.nearestEnemy(u, radius, rt.flags.deckThreatFilter);
}

// 救援の判定と迎撃先で同じ間合いを見る。大筒の段で遠い敵を追い続けない。
function kukiThreatRadius(F) {
  return F.step === 4 && !F.bigSunk ? F.kukiDanger ? 4.5 : 3.5 : F.kukiDanger ? 8 : 6;
}

// 舟上の敵ではなく、同じ甲板へ上がった敵を迎える場所を短く示す。
function deckGuardTask(enemy) {
  if (enemy.pos.z >= 9) return '南の乗り口に上がった敵を突け';
  if (enemy.pos.z >= 2) return '屋形の前の敵を突け';
  if (enemy.pos.x <= -2) return '西の船べりの敵を海へ突き落とせ';
  return '甲板に上がった敵を突け';
}

function kukiGuardTask(F) {
  return F.kukiRetired ? '屋形の脇で九鬼嘉隆を守れ' : '屋形の前で九鬼嘉隆を守れ';
}
function rescueTask(rt) {
  const F = rt.flags, u = rt.player.u, goal = F.roofDanger ? F.roofPost : F.kukiU.pos;
  const q = deckWay(u, goal);
  const around = u.pos.y <= DECK.y + 0.5 && Math.hypot(q.x - goal.x, q.z - goal.z) > 0.1;
  if (F.roofDanger) return around ? '屋形が危ない。脇を通って前へ戻れ' :
    F.deckLost >= 10 ? '屋形を奪われる。前の敵を押し返せ' : '屋形が危ない。前の敵を押し返せ';
  return around ? '屋形の脇を通り、九鬼嘉隆を守れ' : kukiGuardTask(F);
}

// 12/11 kaito_play_1211 の19（描かずの通し 292〜400秒：右上が「九鬼嘉隆を守れ。敵の隙に突け」「目の前の敵へ向き、構えて防げ」
//   「屋形の脇で九鬼嘉隆を守れ」「甲板に上がった敵を突け」「九鬼嘉隆が危ない。脇を戻れ」と二〜六秒ごとに入れ替わった）：
//   守りの札は言い換えをやめて一つの行に固める。どこへ行くかは印と九鬼の頭上の印で見せる（?k1211kz=0 で前）
const K1211KZ = !/[?&]k1211kz=0(&|$)/.test(globalThis.location?.search || '');
// 12/12 物差しの問1（同じ任務が二度出ない・all_battles_friend_rules_1212）：大筒と乗り口の段で、寄る・玉込め・守りの細かい札が右上の一行を何度も上書きし
//   「大筒へ進め」「屋形の脇から前へ回れ」「九鬼を守れ」が十数度ずつ出直していた。右上は段の札のまま、細かい今する事は下の補足（objProgress）とピンだけにする。?k1212kz=0 で前
const K1212KZ = !/[?&]k1212kz=0(&|$)/.test(globalThis.location?.search || '');
const K1213KZ3 = !/[?&]k1213kz3=0(&|$)/.test(globalThis.location?.search || '');   // ③は本人が一人討つまで済ませない（③の段の中）
// 12/19 23:45 UTC クラウド 木津川口の一時間の持ち主（act bot --mobile 描かず 2331 の一本：③が285→616秒の三百三十秒続き、本人の討ち取り0のまま命を削られ倒れた）：
//   ③で本人が討てない間に本人へ向ける敵は、近い者でなく手負いの者（命の割合の低い者）を先にする（敵の数・強さは同じ）。
//   あわせて討てない時に前の条件で進める刻限を七分→五分（一戦十五分の内で③だけが半分を食わない）。?kz1219pk3=0 で前
const KZ1219PK3 = !/[?&]kz1219pk3=0(&|$)/.test(globalThis.location?.search || '');
const K1212KZG = !/[?&]k1212kzg=0(&|$)/.test(globalThis.location?.search || '');   // ①②の鉄砲の組の刃も本人の近くで半分に（下の _kzShare）
const K1212KZT = !/[?&]k1212kzt=0(&|$)/.test(globalThis.location?.search || '');   // ①②の抜け駆けの渡りかけも伏せる（下の raidHide）
const K1212KZF = !/[?&]k1212kzf=0(&|$)/.test(globalThis.location?.search || '');   // ②の火消しの段の抜け駆け（下の step 2）
// 12/26 13:50 UTC クラウド 木津川口の一時間の持ち主（kaito 12/06「何もしなくても段が進むのは不可」・K1497）：②の火消しは、本人が桶を運ばず斬り合いもしないと
//   水夫が三十五・五十五秒に二つ、百十秒に三つ目を消して③へ進んでいた（立っているだけで段が済む）。水夫の手伝いは本人が一つ消すか、討つか、乗り口で十秒渡り合った後だけにし、
//   誰も火に掛からず百五十秒たてば屋形に火が回って負け（?k1226kzfi=0 で前）
const K1226KZFI = !/[?&]k1226kzfi=0(&|$)/.test(globalThis.location?.search || '');
// 1/02 クラウド 木津川口の一時間の持ち主（K0102KZW・台帳 19334 の未）：②火の段で遊び手（bot）が水桶の一m 先に二十秒立ち、
//   三・五m 内の甲板の敵と打ち合い続けて桶の長押し（一秒）に入らず、火は三本とも水夫が消した。桶・火の札の届く内にいて、
//   命が半分あり、槍の間合い（一・六m）に敵がいない時は、先に長押しで桶を取る・水を掛ける（人が押すのと同じ口・遊び手の頭だけ。?k0102kzw=0 で前）
//   あわせて、水桶 water0（-5,-8）と火 f0（-2,-8）は西の大筒 g0 の押し場（-3.4,-9 ほど）と重なり、近い方の札が毎コマ入れ替わって
//   長押しが 0 へ戻った（bot 0327：桶の脇に四十秒・手は空のまま）。人が押しても同じなので、②の桶と火の札に prio 2 を持たせ大筒より先に出す（桶と火は②の間だけ在る）
const K0102KZW = !/[?&]k0102kzw=0(&|$)/.test(globalThis.location?.search || '');
const K1226KZFR = !/[?&]k1226kzfr=0(&|$)/.test(globalThis.location?.search || '');   // ②の火消しで船べり越しの舟の敵との突き合いも渡り合いに（下の step 2）
// 同じ回：①の大筒も、本人が大筒へ来ず一人も討たないまま百八十秒たつと大筒衆が撃って段が済んでいた（F.pf1 は誰も立てない字）。手伝いは本人が来るか討った後だけにし、
//   三百秒たっても来ず討たずなら持ち場を空けた負け（?k1226kzho=0 で前）
const K1226KZHO = !/[?&]k1226kzho=0(&|$)/.test(globalThis.location?.search || '');
const K1226KZ4P = !/[?&]k1226kz4p=0(&|$)/.test(globalThis.location?.search || '');
// 12/26 14:40 UTC クラウド 木津川口の一時間の持ち主（kaito 12/06「何もしなくても段が進むのは不可」）：③の乗り口も、本人が一人も討たず乗り口にも立たないまま
//   三百秒たつと討ち取りの条件が外れ、味方が甲板の敵を討ち尽くせば（cleared）大将船の段へ進んでいた。時で外すのは本人がこの段で一人討つか乗り口で四十五秒渡り合った時だけにし、
//   三百三十秒たっても討たず立たずなら乗り口を空けた負け（?k1226kzb3=0 で前）。兵の数・湧き・出し入れ・描く物は触らない
const K1226KZB3 = !/[?&]k1226kzb3=0(&|$)/.test(globalThis.location?.search || '');
const K1227KZWS = !/[?&]k1227kzws=0(&|$)/.test(globalThis.location?.search || '');   // 渡りの一コマ二・五m 超えの置き直しは今の所から歩き直す（syncShipCrew）
const K1227KZDF = !/[?&]k1227kzdf=0(&|$)/.test(globalThis.location?.search || '');   // 甲板の高さで倒れた舟の者の亡骸を舟の床へ運ばない（shipFall）
const K1228KZDH = !/[?&]k1228kzdh=0(&|$)/.test(globalThis.location?.search || '');   // 舷の外・舟の床の高さでない所で倒れた舟の者も舟の床へ運ばない（shipFall）
const K1227KZRG = !/[?&]k1227kzrg=0(&|$)/.test(globalThis.location?.search || '');   // ⑤⑥でも屋形が押される間は屋形の前のピンを出す（下の kuki の印）
const K1212KZV = !/[?&]k1212kzv=0(&|$)/.test(globalThis.location?.search || '');   // 12/12 17:55 クラウド 木津川口の持ち主（重さ・引っかかり）：launch と surge が同じコマで小早を二艘作る所をずらす
const K1212KZSG = !/[?&]k1212kzsg=0(&|$)/.test(globalThis.location?.search || '');   // 一斉の寄せ（surge）の二艘目からをコマを分けて出す（下の surge）
const KZ_GUARD = /九鬼嘉隆|^屋形(?:が|の前の敵)|^目の前の敵に向き|甲板に上がった敵を突け|乗り口に上がった敵を突け|船べりの敵を海へ突き落とせ/;
function kzOneGuard(task) {
  return K1211KZ && KZ_GUARD.test(task || '') ? '甲板の敵を討ち、九鬼嘉隆と屋形を守れ' : task;
}

function closeGuardTask(F) {
  return F.roofDanger ? '屋形が危ない。近い敵を突け' :
    F.kukiDanger ? '九鬼嘉隆を守れ。敵の隙を突け' : '目の前の敵に向き、構えて防げ';
}

// 行き先には場所だけを書く。携帯の札へ任務の全文を重ねない。
function rescuePlace(rt) {
  const F = rt.flags, goal = F.roofDanger ? F.roofPost : F.kukiU.pos;
  const q = deckWay(rt.player.u, goal);
  return rt.player.u.pos.y <= DECK.y + 0.5 && Math.hypot(q.x - goal.x, q.z - goal.z) > 0.1 ?
    '屋形の前の角' : F.roofDanger ? '屋形の前' : '九鬼嘉隆のそば';
}

// 南に固定せず、次に敵が上がる乗り口へ案内する。自動の遊び手も同じ船を選ぶ。
function nextBoardingBoat(rt) {
  let next = null, distance = Infinity;
  for (const boat of rt.flags.boats) {
    if (!boat.alive || boat.big || boat.supply || boat.damageStage || boat.withdrawing || !boat.remaining) continue;
    const d = boat.landed ? 0 : Math.hypot(boat.t.x - boat.x, boat.t.z - boat.z) +
      (boat.approach ? Math.hypot(boat.dock.x - boat.t.x, boat.dock.z - boat.t.z) : 0);
    if (d < distance) { next = boat; distance = d; }
  }
  return next;
}

// 射界の判定は発砲と狙い札で共有する。船の形や兵は増やさない。
// 12/19 18:20 UTC クラウド 木津川口の一時間の持ち主（天王寺の関所 ✕＝①の斬り合いの中央値 0・点16。描かずの写しで、①の抜け駆けの小早六艘のうち五艘は
//   乗り口へ着く前に大筒（本人と大筒衆の援護）に当たり、乗員八人が舟ごと沈んで一人も甲板へ上がらなかった）：船べりへ真っすぐ漕ぎ込む抜け駆けの小早は
//   筒先の下へ潜る（大筒は寄る船の横腹を狙う物で、舷に付く小舟は撃てない）ので、①②の大筒の的から外し、乗り口で槍で迎えさせる。舟の数・人数・強さは同じ。?k1219kzu=0 で前
const K1219KZU = !/[?&]k1219kzu=0(&|$)/.test(globalThis.location?.search || '');
const K1223KZT = !/[?&]k1223kzt=0(&|$)/.test(globalThis.location?.search || '');
const K1223KZW = !/[?&]k1223kzw=0(&|$)/.test(globalThis.location?.search || '');
// 12/24 13:20 クラウド 木津川口の一時間の持ち主（act bot 1256 の一言「簡単すぎるかも。もっと強い奴と斬り合いたい」・段5 の四百三十秒で本人の相手は軽い乗り手だけ）：
//   ⑤の殿の小早の侍のうち一人を兜の組頭にし、命を二倍・刃を常の重さ（0.7→1.0 はその一人だけ）にする。人数・舟の数・描く数は同じ（重さを増やさない）。?k1224kzr=0 で前
const K1224KZR = !/[?&]k1224kzr=0(&|$)/.test(globalThis.location?.search || '');
const K1225KZB = !/[?&]k1225kzb=0(&|$)/.test(globalThis.location?.search || '');
const K1225KZD = !/[?&]k1225kzd=0(&|$)/.test(globalThis.location?.search || '');
// 12/25 08:50 UTC クラウド 木津川口の一時間の持ち主（act bot 0836「ちょっと簡単すぎるかも。もっと強い奴と斬り合いたい」・受けた傷 侍4・名のある将 本人0/味方0/他0・手柄 名0）：
//   組頭（K1225KZB/D・K1224KZR）は命二倍でも名が無く、他の兵と見分けが付かず、味方の刃に削られて本人と斬り合わずに倒れていた。
//   ③の初めの舟と⑤の殿の初めの舟の組頭を、役の名「村上の侍頭」（村上水軍の侍頭・名の伝わらない者なので役の名）の名のある将にする。
//   本人でない者の傷は一割五分（賤ヶ岳・道明寺・根来と同じ手）、本人が甲板の三十m 内で命が四割より多い間は本人へ向かって斬り合う。人数・舟の数・描く数は同じ。?k1225kzn=0 で前
const K1225KZN = !/[?&]k1225kzn=0(&|$)/.test(globalThis.location?.search || '');
const K1225KZT = !/[?&]k1225kzt=0(&|$)/.test(globalThis.location?.search || '');
const K1225KZY = !/[?&]k1225kzy=0(&|$)/.test(globalThis.location?.search || '');   // ③⑤⑥の乗り手の刃 0.85（下の launch）   // ③は本人の三討ちまで（下の pk3）
function kzNamedLead(F, lead) {
  if (!K1225KZN || !lead) return;
  const k = F.step >= 5 ? 'kzNm5' : 'kzNm3';
  if (F[k]) return;
  F[k] = lead; lead.name = '村上の侍頭'; lead.namedFoe = true; lead.takeNonPlayer = 0.15;
}
function kzNamedTick(rt) {
  const F = rt.flags, me = rt.player?.u;
  if (!K1225KZN || !me || rt.t < (F._kzNmT || 0)) return;
  F._kzNmT = rt.t + 0.5;
  for (const L of [F.kzNm3, F.kzNm5]) {
    if (!L || !L.alive || L.gone || L.fleeing || L.group?.routed || L.shipTransit?.active) continue;
    // 12/26 07:50 UTC クラウド 木津川口の一時間の持ち主（K1497・act bot 0729：討51 なのに名のある将 本人0/味方1＝村上の侍頭が味方の二m の刃で倒れ、手柄 名0）：
    //   本人が生きて同じ甲板の高さの三十m 内にいる間、侍頭の命が四割を切ったら本人でない者の傷は通さない（止めは本人の手。黒井の物頭と同じ手）。
    //   本人が遠い・倒れた時は前の一割五分に戻す（討ち残りで段が詰まらない）。命・刃・人数・描く数は同じ。?k1226kzm=0 で前
    if (K1226KZM) L.takeNonPlayer = me.alive && L.hp <= L.maxHp * 0.4 && Math.abs(L.pos.y - me.pos.y) < 1.2 && Math.hypot(L.pos.x - me.pos.x, L.pos.z - me.pos.z) < 30 ? 0 : 0.15;
    if (me.alive && me.hp > me.maxHp * 0.4 && Math.abs(L.pos.y - me.pos.y) < 1.2 && Math.hypot(L.pos.x - me.pos.x, L.pos.z - me.pos.z) < 30 && L.target !== me) { L.target = me; L.aiT = 0; }
    // 12/26 01:00 UTC クラウド 木津川口の一時間の持ち主（K1497・act bot 0030「ちょっと簡単すぎるかも。もっと強い奴と斬り合いたい」・突き66/当たり65・受けた傷 侍2）：
    //   村上の侍頭は本人と四m 内で振っていない間、半ばの割で構え直す（共通の受け＝正面だけ・続けて二度まで）。一太刀で崩れず、打ち合う相手にする。
    //   命・刃・人数・描く数は同じ（重さを増やさない）。?k1226kzg=0 で前
    if (K1226KZG && me.alive && L.target === me && !L.atk && !L.swing && !(L.stagger > 0) && Math.abs(L.pos.y - me.pos.y) < 1.2
      && Math.hypot(L.pos.x - me.pos.x, L.pos.z - me.pos.z) < 4 && Math.random() < 0.5) L.guarding = Math.max(L.guarding || 0, 0.6);
  }
}
const K1226KZG = !/[?&]k1226kzg=0(&|$)/.test(globalThis.location?.search || '');
const K1226KZM = !/[?&]k1226kzm=0(&|$)/.test(globalThis.location?.search || '');
const K1228KZRC = !/[?&]k1228kzrc=0(&|$)/.test(globalThis.location?.search || '');
const KZ_RC_WAY = [{ x: 0, z: 0 }, { x: 0, z: 0 }, { x: 0, z: 0 }];
const KZ_RC_P = { x: 0, z: 0 };
const K1228KZRL = !/[?&]k1228kzrl=0(&|$)/.test(globalThis.location?.search || '');
// 12/24 15:45 UTC クラウド 木津川口の一時間の持ち主（14:30 の回の【未】act bot 1435：⑥兵糧船の段 411〜610秒の二百秒、本人は西の大筒に付き討4。
//   護衛の小早は「西の大筒を黙らせに」来る筋なのに、乗り移った者は本人を甲板の水夫と同じ重みで選び、乗り口の際の味方と斬り合って尽きていた）：
//   ⑥の間は護衛の小早（rear）の者も①の抜け駆けと同じく大筒に付く本人を名指しで狙う（舟・人数・強さは同じ＝重さを増やさない）。?k1224kzh=0 で前
const K1224KZH = !/[?&]k1224kzh=0(&|$)/.test(globalThis.location?.search || '');
const K1223KZH = !/[?&]k1223kzh=0(&|$)/.test(globalThis.location?.search || '');
const K1223KZQ = !/[?&]k1223kzq=0(&|$)/.test(globalThis.location?.search || '');
const K1223KZC = !/[?&]k1223kzc=0(&|$)/.test(globalThis.location?.search || '');
const K1223KZD = !/[?&]k1223kzd=0(&|$)/.test(globalThis.location?.search || '');
function cannonTarget(F, c) {
  let best = null, distance = F.step === 4 ? 60 : 95;
  for (const b of F.boats) {
    if (K1219KZU && b.raid && F.step <= 2) continue;
    if (!b.alive || b.damageStage || b.withdrawing || b.landed && !b.big && !b.ranged || F.step === 4 && b !== F.big || KZ_ANY && (F.step === 2 || F.step === 3 || F.step === 5) && (b.big || b.supply) || F.step === 6 && !b.supply || b.x >= c.x - 3 || Math.abs(b.z - c.z) > (c.x - b.x) * 0.55 + 3) continue;
    const d = Math.hypot(b.x - c.x, b.z - c.z);
    // 撃てる船を先に選ぶ。射程外の兵糧船を待って、迫る小早を見送らない。
    // 同じ射撃条件なら兵糧船を優先する。大将船は横腹を待つ。
    const score = d - (b.supply ? 200 : 0) - (d <= KZ_RANGE && cannonFacing(b, c) ? 400 : 0);
    if (d <= (F.step === 4 ? 60 : 95) && (!best || score < distance)) { best = b; distance = score; }
  }
  return best;
}
// 11/14 K143（kaito 11/7「弾で船が壊れるのを見たい」）：大筒の黒い玉が筒先から弧を描いて飛び、当たった小早の舷から
//   板と楯が飛び散って海へ落ちる。玉一つと破片十四枚を戦の始めに作って使い回す（毎回 new しない）
function cannonFxInit(rt) {
  const F = rt.flags, M = shipMats(), R = rigParts();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshStandardMaterial({ color: 0x1c1b1a, roughness: 0.5, metalness: 0.4 }));
  ball.visible = false; rt.scene.add(ball);
  F.ball = { m: ball, at: -100, a: new THREE.Vector3(), b: new THREE.Vector3() };
  F.debris = [];
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(R.box, i % 3 ? M.wood : M.dark); m.visible = false; rt.scene.add(m);
    F.debris.push({ m, t: 99, v: new THREE.Vector3(), w: new THREE.Vector3() });
  }
}
function cannonBall(rt, c, target, dur = 0) {
  const B = rt.flags.ball; if (!B) return;
  B.at = rt.t; B.a.set(c.x - 1.4, DECK.y + 1.0, c.z); B.b.set(target.x, dur ? 0.3 : 1.3, target.z); B.dur = dur;
}
function smashDebris(rt, b, c) {
  const F = rt.flags; if (!F.debris) return;
  const sx = Math.sign(c.x - b.x) || 1, n = S.reduceMotion ? 6 : F.debris.length;
  for (let i = 0; i < n; i++) {
    const d = F.debris[i], m = d.m, s = Math.sin(i * 12.9898) * 0.5 + 0.5;
    d.t = 0;
    if (i % 4 === 0) m.scale.set(0.08, 0.9, 1.1);        // 舷の楯
    else m.scale.set(0.2, 0.09, 0.9 + s * 1.4);         // 割れた板
    m.position.set(b.x + sx * (0.8 + s * 0.6), 1.0 + s * 0.6, b.z + (i / n - 0.5) * 5);
    m.rotation.set(s * 3, i, s * 2);
    d.v.set(sx * (-1.5 + s * 5), 3.5 + ((i * 7) % 5) * 1.1, (i / n - 0.5) * 4);
    d.w.set(2 + s * 6, (i % 3 - 1) * 4, 3 - s * 5);
    m.visible = true;
  }
}
function cannonFx(rt, dt) {
  const F = rt.flags, B = F.ball;
  if (B) {
    const k = (rt.t - B.at) / (B.dur || 0.6);
    B.m.visible = k >= 0 && k < 1;
    if (B.m.visible && B.dur) arcPoint(B.m.position, B.a, B.b, k);   // 狙って撃った玉は狙いの弧の通りに飛ぶ
    else if (B.m.visible) { B.m.position.lerpVectors(B.a, B.b, k); B.m.position.y += Math.sin(k * Math.PI) * 1.2; }
  }
  for (const d of F.debris || []) {
    if (d.t > 5) continue;
    d.t += dt;
    const m = d.m;
    if (d.t > 5) { m.visible = false; continue; }
    if (m.position.y > 0.05 || d.v.y > 0) {
      d.v.y -= 9.8 * dt;
      m.position.addScaledVector(d.v, dt);
      m.rotation.x += d.w.x * dt; m.rotation.y += d.w.y * dt; m.rotation.z += d.w.z * dt;
    } else {
      // 海へ落ちた板は浮いて漂い、ゆっくり沈む
      d.v.set(d.v.x * 0.2, 0, d.v.z * 0.2); d.w.multiplyScalar(0);
      m.position.x += d.v.x * dt; m.position.z += d.v.z * dt;
      m.position.y = 0.05 - Math.max(0, d.t - 3) * 0.3;
    }
  }
}
function broadside(b, c) { return Math.abs(Math.sin(b.m.rotation.y - Math.atan2(c.x - b.x, c.z - b.z))); }
// 乗り込む小舟は船首をこちらへ向ける。横腹だけを待つと、撃つ前に必ず接舷してしまう。
// 決め手となる大将船への一斉射は、従来どおり横腹を待つ。
function cannonFacing(b, c) { return !b.big || broadside(b, c) >= (K1213KZ ? 0.2 : 0.4); }
// 「待て」の間に撃つ釦を出さない。狙い札と長押し完了時も同じ射撃条件を見る。
// 12/05 17:05 クラウド 木津川口の持ち主（journey_trace 519〜569秒：兵糧船を止めた後の続きの段で、段の札「舷に斬り込む毛利の水夫を討て」
//   「焼き船から上がる毛利の決死の組を討て」が四秒で「船べりの大筒へ進め」「屋形の脇から前へ回れ」に戻され、本人が斬り合いから大筒へ歩かされた。
//   act bot の⑤の討ち取り 0〜6）→ 兵糧船の段の大筒は、兵糧船が済むまで（続きの段・余韻では撃つ札も案内も出さない）
function kzSupplyGuns(F) { return F.step === 6 && !F.kzYoin && F.k652m !== 'on' && F.k652m !== 'done' && !F.kzHyoro?.done; }
function cannonReady(rt, c, playerShot = true) {
  const F = rt.flags;
  if (F.ending || rt.over || !rt.player.u.alive ||
      !(F.step === 1 || F.step === 4 && !F.bigSunk || kzSupplyGuns(F) || KZ_ANY && playerShot && kzBtnOn(F)) || rt.t < c.cd) return false;
  if (!playerShot && (F.step === 1 || F.step === 4)) {
    // 乗り口で戦う本人の近くに敵がいても、離れた大筒衆の援護まで止めない。
    // 筒の持ち場へ敵が迫る時は撃たず、射程・横腹・玉込めは本人と同じ条件にする。
    // 11/21 持ち主（K564 frame_prof MOBILE 600秒：cannonReady が三門ごとに全兵 約2000人を見ていた）：甲板の斬り合う敵は一コマに一度だけ拾う（同じ答え）
    if (F.kzThrT !== rt.t) {
      F.kzThrT = rt.t;
      const threats = F.kzThr || (F.kzThr = []);
      threats.length = 0;
      for (const u of deckFoes(rt)) if (deckEnemy(u) && deckMeleeThreat(u)) threats.push(u);
    }
    for (const u of F.kzThr) if (
        Math.hypot(u.pos.x - c.post.x, u.pos.z - c.post.z) < 3.5 &&
        !rt.army.wallBetween(c.post, -1, u.pos)) return false;
  } else if (!K1213KZ && (F.cannonGuard || F.kukiDanger)) return false;
  const b = cannonTarget(F, c);
  return !!b && Math.hypot(b.x - c.x, b.z - c.z) <= kzRange(playerShot) && cannonFacing(b, c);
}
// 大筒 i の脇（二・四m 内）に生きた大筒衆が付いているか
function gunnerAt(rt, i) {
  const G = rt.flags.gunners, c = CANNONS[i];
  return !!G && G.units.some((u) => u.alive && !u.fleeing && !u.gone && Math.hypot(u.pos.x - c.x - 1.0, u.pos.z - c.z + 0.9) < 2.4);
}
// 援護の一斉射：込め手の付いた筒から。補いが尽きて込め手が一人もいない時だけ、どの筒からでも（段が進まなくならない）
// 11/19 クラウド持ち主（act bot 五回に一回、段4で大船を待ったまま1080秒の切り上げ）：込め手の補いが本人や敵の近さで止まり、
//   込め手のいない筒しか残らないと援護が出ず、段が終わらなかった。段4に入って百五十秒たったら、込め手が居なくても（艫の水夫が走って）撃つ。
function supportGun(rt, playerShot, force = false) {
  const F = rt.flags;
  const anyManned = CANNONS.some((_, i) => gunnerAt(rt, i));
  const free = force || !anyManned && (F.gunTops || 0) >= 6;
  for (let i = 0; i < F.guns.length; i++) if ((free || gunnerAt(rt, i)) && cannonReady(rt, F.guns[i], playerShot)) return i;
  return -1;
}
function aimWord(b, c) {
  const d = Math.hypot(b.x - c.x, b.z - c.z);
  return d > KZ_RANGE ? 'まだ遠いぞ。玉が届かぬ' : !cannonFacing(b, c) ? '船首しか見えぬ。横腹を狙え' :
    broadside(b, c) < 0.4 ? '敵船が寄ったぞ。狙って放て！' : d > 30 ? '横腹が見えたぞ。筒先を合わせよ' : '敵船が近いぞ。横腹を撃て！';
}
function cannonLabel(rt, c) {
  if (rt.t < c.cd) return `西の大筒・玉込めあと${Math.ceil(c.cd - rt.t)}秒`;
  const b = cannonTarget(rt.flags, c);
  if (!b) return '西の大筒・寄る船を狙え';
  if (Math.hypot(b.x - c.x, b.z - c.z) > KZ_RANGE) return '西の大筒・近寄る船を狙え';   // kaito_play_1211 の7：大筒の札に「待て」を使わない
  return !cannonFacing(b, c) ? '西の大筒・船の横腹を狙え' : '西の大筒・敵船を撃て';
}
function cannonPriority(rt, c) {
  // 今撃てる筒を先に案内する。大将船は横腹を待つ。
  if (rt.t < c.cd) return -200;
  const b = cannonTarget(rt.flags, c);
  if (!b) return 30;
  return Math.hypot(b.x - c.x, b.z - c.z) <= KZ_RANGE && cannonFacing(b, c) ? 200 : 100;
}

// 接舷の鉤（鉤縄）：乗り込みの前に、縄が舷に掛かる見た目（軽い・使い回し・数秒で消す）
let HOOK = null, SUPPLY_BALE = null, SUPPLY_MAT = null;
function grapple(rt, x, z) {
  if (!HOOK) HOOK = { rope: new THREE.CylinderGeometry(0.05, 0.05, 1, 4), hook: new THREE.TorusGeometry(0.22, 0.05, 4, 8), m: new THREE.MeshStandardMaterial({ color: 0x3a2f20, roughness: 0.9 }), i: new THREE.MeshStandardMaterial({ color: 0x4a4440, metalness: 0.5, roughness: 0.5 }) };
  const g = new THREE.Group();
  const h2 = DECK.y + 0.6;
  const rope = new THREE.Mesh(HOOK.rope, HOOK.m); rope.scale.y = h2; rope.position.set(x, h2 / 2, z); g.add(rope);
  const hook = new THREE.Mesh(HOOK.hook, HOOK.i); hook.position.set(x, h2, z); hook.rotation.x = Math.PI / 2; g.add(hook);
  rt.scene.add(g);
  rt.after(9, () => { if (g.parent) rt.scene.remove(g); });
}

function height(x, z) {
  // 海の底
  let h = -3 + 0.4 * Math.sin(x * 0.05) * Math.cos(z * 0.04);
  // 甲板。縁の外は海底のまま。歩く床は準備時にも登録する。
  const dx = Math.max(DECK.x0 - x, x - DECK.x1, 0), dz = Math.max(DECK.z0 - z, z - DECK.z1, 0);
  const d = Math.hypot(dx, dz);
  if (d === 0) return DECK.y;
  // 大坂市立図書館「中世・近世の大坂」：台地以外の多くは低湿地。
  // 近い岸は低い砂州にする。上町台地や堺を数百メートルの沖へ縮めない。
  // 岸と川筋の位置・幅は推定。接舷する小早の動く海域には届かない。
  if (x > 180) {
    const bank = Math.min(1, Math.max(0, (Math.abs(z) - 24) / 46));
    const shore = Math.min(1, (x - 180) / 80);
    h = -3 + 6 * shore * shore * (3 - 2 * shore) * bank * bank * (3 - 2 * bank);
  }
  return h;
}

// ---- 船の形（見回り 10/2：前は箱を並べただけで、甲板は芝の四角・矢倉は灰色の箱・小早は茶色の箱だった） ----
// 画質「高」は参考の復元像に合わせ、箱形の舷を黒い鉄板で覆う。鉄張りの範囲は推定。
// 舷の上に狭間（鉄砲を出す穴）の並ぶ楯板（垣立）、外の舷に櫓（漕ぐ櫂）、中央の船に二重の矢倉と望楼。
let SHIPTEX = null;
function shipTex() {
  if (SHIPTEX) return SHIPTEX;
  const mk = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  // 鉄の板：一枚 1m×0.5m ほど。継ぎ目は黒く、鋲は少し明るく、板ごとに錆と色むら
  const plate = mk(256, 128, (g, w, h) => {
    g.fillStyle = '#2a2a2e'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const x = c * 64 + (r % 2) * 32, y = r * 32, v = 36 + ((r * 7 + c * 13) % 9);
      g.fillStyle = `rgb(${v},${v},${v + 4})`; g.fillRect(x + 1, y + 1, 62, 30); g.fillRect(x - 255, y + 1, 62, 30);
      g.fillStyle = 'rgba(110,60,30,0.18)'; g.fillRect(x + 8 + (c * 11) % 30, y + 18, 20, 10);
      g.fillStyle = '#5a5650'; for (let k = 0; k < 6; k++) { g.fillRect(x + 4 + k * 11, y + 3, 2, 2); g.fillRect(x + 4 + k * 11, y + 27, 2, 2); }
    }
    // 鉄板の段の間に、船体の木の外板を一段のぞかせる（手本の復元像は木の船体に鉄板。黒一色の箱に見えていた。10/29 採点）。張った範囲は推定。
    for (const y of [32, 96]) {
      g.fillStyle = '#4b3a28'; g.fillRect(0, y + 4, w, 24);
      for (let k = 0; k < 9; k++) { g.fillStyle = `rgba(${k % 2 ? '30,20,12' : '120,92,60'},0.35)`; g.fillRect(0, y + 6 + k * 2.4 + (k % 3), w, 1); }
      g.fillStyle = '#1d1712'; for (let c = 0; c < 3; c++) g.fillRect(c * 96 + 30 + (y % 64), y + 4, 2, 24);
      g.fillStyle = '#1a1a1c'; g.fillRect(0, y + 3, w, 1.5); g.fillRect(0, y + 28, w, 1.5);
    }
  });
  // 楯板（垣立）：鉄の板に、角を丸めた狭間を一間ごとに。上は白木の笠木
  const tate = mk(256, 64, (g, w, h) => {
    g.fillStyle = '#2a2a2e'; g.fillRect(0, 0, w, h);
    for (let c = 0; c < 4; c++) { g.fillStyle = c % 2 ? '#34312d' : '#302d2a'; g.fillRect(c * 64 + 1, 8, 62, 56); }
    g.fillStyle = '#6a5a44'; g.fillRect(0, 0, w, 8);
    g.fillStyle = '#0a0908'; for (let c = 0; c < 4; c++) { g.beginPath(); g.roundRect(c * 64 + 25, 25, 14, 18, 5); g.fill(); }
    g.fillStyle = '#5a5650'; for (let c = 0; c < 4; c++) for (const y of [12, 58]) for (const x of [6, 56]) g.fillRect(c * 64 + x, y, 2, 2);
    // 鉄板の裾から楯板の木の板がのぞく（木目の横筋と板の継ぎ目。10/29 採点：鉄の黒一色）。
    g.fillStyle = '#4e3c29'; g.fillRect(0, 50, w, 14);
    for (let k = 0; k < 5; k++) { g.fillStyle = `rgba(${k % 2 ? '28,19,11' : '125,96,62'},0.4)`; g.fillRect(0, 52 + k * 2.4, w, 1); }
    g.fillStyle = '#1c1611'; for (let c = 0; c < 4; c++) g.fillRect(c * 64 + 40, 50, 2, 14);
    g.fillStyle = '#141416'; g.fillRect(0, 49, w, 1.5);
  });
  // 板（小早・矢倉の下見板）：横に張った板と継ぎ目
  const board = mk(128, 128, (g, w, h) => {
    g.fillStyle = '#4a3a2a'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) {
      const y = r * 16, v = 62 + (r * 5) % 14;
      g.fillStyle = `rgb(${v + 12},${v},${v - 14})`; g.fillRect(0, y + 1, w, 14);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, y + 15, w, 1); g.fillRect((r * 37) % w, y + 1, 1, 14);
      g.fillStyle = 'rgba(24,18,12,0.2)'; g.fillRect((r * 19) % 96, y + 8, 28, 5);
      g.strokeStyle = 'rgba(155,117,75,0.25)';
      g.beginPath(); g.moveTo(0, y + 4); g.quadraticCurveTo(64, y + 2 + r % 4, w, y + 5); g.stroke();
    }
  });
  // 舷だけは高さ全体に絵を張る。水際の濡れを一メートルごとに繰り返さない。
  const hull = mk(256, 256, (g, w, h) => {
    g.drawImage(board.image, 0, 0, w, h);
    for (let x = 20; x < w; x += 64) {
      g.fillStyle = '#292a28'; g.fillRect(x, 0, 7, h);
      g.fillStyle = '#77736b';
      for (let y = 9; y < h; y += 23) { g.beginPath(); g.arc(x + 3.5, y, 1.5, 0, Math.PI * 2); g.fill(); }
    }
    const wet = g.createLinearGradient(0, 110, 0, 200);
    wet.addColorStop(0, 'rgba(18,32,29,0)'); wet.addColorStop(0.35, 'rgba(18,32,29,.28)'); wet.addColorStop(1, 'rgba(13,26,24,.65)');
    g.fillStyle = wet; g.fillRect(0, 100, w, h - 100);
    g.strokeStyle = 'rgba(12,24,22,.3)';
    for (let x = 3; x < w; x += 11) { g.beginPath(); g.moveTo(x, 112 + (x * 7) % 27); g.lineTo(x + 2, 180 + x % 40); g.stroke(); }
  });
  const deck = mk(1024, 1024, (g, w, h) => {
    g.fillStyle = '#171b1a'; g.fillRect(0, 0, w, h);
    // 板の端を互い違いにし、絵の端をまたぐ板も描いて繰り返しをつなぐ。
    for (let i = 0; i < 32; i++) for (let j = -1; j < 8; j++) {
      const x = i * 32, y = j * 128 + (i * 47) % 128, v = (i * 17 + (j + 1) * 11) % 23;
      g.fillStyle = `rgb(${77 + v},${69 + v},${54 + v})`; g.fillRect(x + 1, y + 1, 30, 126);
      g.strokeStyle = 'rgba(70,48,27,.28)'; g.lineWidth = 1;
      for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(x + 4 + k * 5, y + 2); g.quadraticCurveTo(x + 3 + k * 5 + v % 5, y + 70, x + 4 + k * 5, y + 125); g.stroke(); }
      if ((i + j) % 3) {
        g.beginPath(); g.ellipse(x + 9 + v % 13, y + 20 + (i * 31 + j * 43) % 85, 1.5 + v % 3, 4 + v % 7, (v - 11) * 0.035, 0, Math.PI * 2); g.stroke();
      }
      // 木目に沿う擦れと、継ぎ目へ染みた水。板ごとに位置と濃さを変える。
      g.strokeStyle = 'rgba(214,189,144,.22)';
      for (let k = 0; k < 4; k++) {
        const xx = x + 4 + (v * 7 + k * 13) % 24, yy = y + 12 + (v * 11 + k * 23) % 70;
        g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + .7, yy + 18 + v); g.stroke();
      }
      if ((i * 3 + j + 4) % 4 === 0) {
        const wet = g.createLinearGradient(x, 0, x + 30, 0);
        wet.addColorStop(0, 'rgba(30,42,35,.36)'); wet.addColorStop(.65, 'rgba(30,42,35,.08)'); wet.addColorStop(1, 'rgba(30,42,35,0)');
        g.fillStyle = wet; g.fillRect(x + 1, y + 1, 30, 48 + v * 3);
      }
      g.fillStyle = '#171a19'; for (const yy of [y + 5, y + 121]) { g.fillRect(x + 5, yy, 1.5, 1.5); g.fillRect(x + 25, yy, 1.5, 1.5); }
    }
    // 舷の水濡れと、踏みならされた中央。甲板全体へ一度だけ張る。
    const edge = g.createLinearGradient(0, 0, w, 0);
    for (const [at, alpha] of [[0, .76], [.14, .43], [.36, .05], [.64, .05], [.86, .43], [1, .76]])
      edge.addColorStop(at, `rgba(9,20,21,${alpha})`);
    g.fillStyle = edge; g.fillRect(0, 0, w, h);
    // 実際の三門と舳先の口前。煤・火薬・水の染みを床の絵へ焼き込む。
    const stain = (x, z, rx, rz, opacity) => {
      g.save(); g.translate((x / 10.6 + .5) * w, (z + 18.4) / 31.4 * h);
      g.scale(rx / 10.6 * w, rz / 31.4 * h);
      const soot = g.createRadialGradient(0, 0, .08, 0, 0, 1);
      // 11/19 08:40 クラウド持ち主（⑥写真 300秒 874×402）：真っ黒の丸が甲板に墨の塊のように浮いて見えた。
      //   火薬の煤は板目に擦れた灰茶の薄い汚れにする（色を焦げ茶へ・濃さを四割強に・縁を早く薄める）
      opacity *= .42;
      soot.addColorStop(0, `rgba(38,31,25,${opacity})`); soot.addColorStop(.35, `rgba(44,37,30,${opacity * .55})`); soot.addColorStop(1, 'rgba(44,37,30,0)');
      g.fillStyle = soot; g.fillRect(-1, -1, 2, 2); g.restore();
    };
    for (const c of CANNONS) {
      stain(c.x + .2, c.z, 1.25, 1.3, .6);
      stain(-5.1, c.z, 1.15, .65, .95);
      for (let k = 0; k < 16; k++) stain(-5.15 + (k * 7 % 13) * .09, c.z + Math.sin(k * 2.4) * .65, .045, .04, .7);
    }
    stain(0, -17.5, 1.2, 1.3, .85);
  });
  // 舷の濡れと大筒の煤を実際の位置へ合わせ、甲板全体に一度だけ張る。
  deck.wrapS = deck.wrapT = THREE.ClampToEdgeWrapping;
  // 同じ長さ・間隔の縞にせず、切れた白波と暗い谷を散らす。端の九枚を描いて継ぎ目を消す。
  const sea = mk(512, 512, (g, w, h) => {
    g.fillStyle = '#2c4852'; g.fillRect(0, 0, w, h); // 10/30：水色の平らな板に見えた。深い灰青へ
    // 12/05 クラウド 木津川口の持ち主（⑥写真 90秒「海に真っすぐな斜めの筋が何本も通る」）：筆の置き場を i×定数の余りで決めていたので、
    //   点が格子の数本の直線に並び、八十回の繰り返しで海の端まで続く筋になっていた。横は決まった乱れ（毎回同じ）、縦は黄金比で均す（塊も筋も作らない）。筆の数・形・色は同じ
    const hash = (k) => { const v = Math.sin(k * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); };
    for (let i = 0; i < 118; i++) {
      const x = hash(i + 1) * w, y = ((i * 0.6180339887) % 1) * h, len = 12 + (i * 31) % 77;
      for (let sx = -w; sx <= w; sx += w) for (let sy = -h; sy <= h; sy += h) {
        const xx = x + sx, yy = y + sy;
        g.strokeStyle = 'rgba(16,43,55,.22)'; g.lineWidth = 5;
        g.beginPath(); g.moveTo(xx, yy + 5); g.quadraticCurveTo(xx + len * .4, yy - 1, xx + len, yy + 3); g.stroke();
        g.strokeStyle = i % 4 ? 'rgba(135,171,175,.16)' : 'rgba(205,224,216,.32)';
        g.lineWidth = i % 4 ? 1 : 1.5;
        g.beginPath(); g.moveTo(xx, yy); g.bezierCurveTo(xx + len * .27, yy - 5, xx + len * .7, yy + 4, xx + len, yy - 2); g.stroke();
        if (i % 4 === 0) {
          g.fillStyle = 'rgba(218,234,224,.22)';
          for (let j = 0; j < 5; j++) { g.beginPath(); g.ellipse(xx + len * j / 6, yy + 3 + j % 3, 1.4, .8, 0, 0, Math.PI * 2); g.fill(); }
        }
      }
    }
  });
  sea.repeat.set(80, 80);
  // 柱・貫・大筒の台の木肌（10/29 手本と並べて：一色の茶の箱に見えていた）。縦の木目・節・雨だれの黒ずみ・角の擦れ。
  const grain = mk(128, 256, (g, w, h) => {
    g.fillStyle = '#6b5640'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 2) {
      const v = Math.sin(x * 0.37) * 9 + Math.sin(x * 1.9) * 5 + ((x * 53) % 11) - 5;
      g.fillStyle = `rgba(${v > 0 ? '150,120,86' : '30,22,14'},${Math.min(0.32, Math.abs(v) / 40)})`; g.fillRect(x, 0, 2, h);
    }
    g.strokeStyle = 'rgba(28,20,12,0.35)';
    for (let i = 0; i < 9; i++) { const x = (i * 41) % w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, h * 0.3, x - 5, h * 0.6, x + 3, h); g.stroke(); }
    for (let i = 0; i < 3; i++) { const x = 20 + (i * 47) % 90, y = 40 + i * 80; g.fillStyle = 'rgba(40,26,14,0.55)'; g.beginPath(); g.ellipse(x, y, 4, 7, 0, 0, Math.PI * 2); g.fill(); }
    const rain = g.createLinearGradient(0, 0, 0, h);
    rain.addColorStop(0, 'rgba(20,16,12,0.25)'); rain.addColorStop(0.25, 'rgba(20,16,12,0)'); rain.addColorStop(0.8, 'rgba(20,16,12,0.05)'); rain.addColorStop(1, 'rgba(14,12,10,0.4)');
    g.fillStyle = rain; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(12,10,8,0.18)'; g.fillRect((i * 29) % w, (i * 67) % h, 1 + i % 2, 20 + (i * 13) % 50); }
  });
  // 大筒の青銅：鋳肌の斑と緑青、筒先の煤（滑らかな一色の筒にしない）
  const bronze = mk(128, 128, (g, w, h) => {
    g.fillStyle = '#4e4535'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const x = (i * 73) % w, y = (i * 151) % h, r = 1 + (i % 4);
      g.fillStyle = i % 5 === 0 ? 'rgba(70,96,78,0.35)' : i % 3 ? 'rgba(28,24,18,0.3)' : 'rgba(120,100,70,0.25)';
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
  });
  SHIPTEX = { plate, tate, board, hull, deck, sea, grain, bronze };
  return SHIPTEX;
}
let SHIPMAT = null;
// 海上の船は水面と同じ距離の霞へ溶かす。陸の低地用の濃い靄で白く塗り潰さない。
// 硝煙で共通の見通しが縮んでも、海・帆・乗員と同じ150〜360mを保つ。
// 船体だけを手前で白く消すと、旗と兵が海の上へ浮いて見えてしまう。
function shipHaze(mat) {
  mat.onBeforeCompile = shader => {
    // 11/6 fixc0823（critic60「船が海から浮いている」）：水際の板は潮で濡れて黒ずむ。水面から上へ半メートルを暗く塗り、
    //   船の胴が水に浸かって見えるようにする（束ねて描く船も同じ高さで塗る）。
    shader.vertexShader = 'varying float vShipWY;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 shipWP = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        shipWP = instanceMatrix * shipWP;
      #endif
      vShipWY = (modelMatrix * shipWP).y;`);
    shader.fragmentShader = 'varying float vShipWY;\n' + shader.fragmentShader.replace('#include <fog_fragment>', `
      gl_FragColor.rgb *= 1.0 - 0.55 * (1.0 - smoothstep(0.0, 0.6, vShipWY));
      #ifdef USE_FOG
        float shipHaze = smoothstep(150.0, 360.0, length(vFogOff));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, shipHaze);
      #endif
    `);
  };
  mat.customProgramCacheKey = () => 'kizugawa-ship-haze-3';
  return mat;
}
function shipMats() {
  if (SHIPMAT) return SHIPMAT;
  const T = shipTex();
  SHIPMAT = {
    deck: new THREE.MeshStandardMaterial({ map: T.deck, bumpMap: T.deck, bumpScale: 0.012, roughness: 0.4, envMapIntensity: 0.45 }),
    iron: new THREE.MeshStandardMaterial({ map: T.plate, color: 0xb0aaa2, roughness: 0.55, metalness: 0.4, side: THREE.DoubleSide }),
    tate: new THREE.MeshStandardMaterial({ map: T.tate, color: 0xc0b8ae, roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide }),
    board: new THREE.MeshStandardMaterial({ map: T.board, roughness: 0.92, side: THREE.DoubleSide }),
    hull: new THREE.MeshStandardMaterial({ map: T.hull, roughness: 0.8, side: THREE.DoubleSide }),
    rope: new THREE.MeshStandardMaterial({ color: 0x998365, roughness: 1 }),
    wood: new THREE.MeshStandardMaterial({ map: T.grain, bumpMap: T.grain, bumpScale: 0.01, color: 0xb8a68e, roughness: 0.9 }),
    dark: new THREE.MeshStandardMaterial({ map: T.grain, bumpMap: T.grain, bumpScale: 0.01, color: 0x8a7a66, roughness: 0.9 }),
    tile: new THREE.MeshStandardMaterial({ color: 0x514334, roughness: 0.95 }),
    roofWood: new THREE.MeshStandardMaterial({ map: T.grain, bumpMap: T.grain, bumpScale: 0.01, color: 0x9a8264, roughness: 0.9 }),
    plaster: new THREE.MeshStandardMaterial({ color: 0x897352, roughness: 0.95 }),
    black: new THREE.MeshStandardMaterial({ color: 0x141210, roughness: 0.8 }),
    copper: new THREE.MeshStandardMaterial({ map: T.bronze, bumpMap: T.bronze, bumpScale: 0.006, color: 0xd8ccb8, roughness: 0.62, metalness: 0.45 }),
  };
  for (const mat of Object.values(SHIPMAT)) shipHaze(mat);
  return SHIPMAT;
}
// 大安宅船だけの鉄張り。鋲と狭間はキャンバスにまとめ、面の数を増やさない。
let IRONSHIP = null;
function ironShipMats() {
  if (IRONSHIP) return IRONSHIP;
  const make = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  };
  const armor = make(512, 256, (c, w, h) => {
    c.fillStyle = '#171513'; c.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 8; k++) {
      const x = k * 64, y = r * 64, v = 38 + (r * 7 + k * 3) % 9;
      c.fillStyle = `rgb(${v},${v},${v + 4})`; c.fillRect(x + 2, y + 2, 60, 60);
      c.strokeStyle = '#101316'; c.strokeRect(x + 3, y + 3, 58, 58);
      for (const a of [8, 24, 40, 56]) for (const edge of [8, 56]) {
        for (const [xx, yy] of [[x + a, y + edge], [x + edge, y + a]]) {
          c.fillStyle = '#0d1113'; c.beginPath(); c.arc(xx, yy + 1, 2.6, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#697174'; c.beginPath(); c.arc(xx, yy, 1.8, 0, Math.PI * 2); c.fill();
        }
      }
    }
    // 鉄板の段の間に、船体の木の外板を一段ずつのぞかせる（手本の復元像は木の船体に鉄板。黒一色の箱に見えていた。10/29 採点）。張り分けは推定。
    for (const y of [64, 192]) {
      c.fillStyle = '#3f3022'; c.fillRect(0, y + 2, w, 60);
      for (let k = 0; k < 4; k++) {
        const v = 58 + (k * 9) % 14; c.fillStyle = `rgb(${v + 10},${v - 2},${v - 18})`; c.fillRect(0, y + 3 + k * 15, w, 13);
        c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(0, y + 16 + k * 15, w, 2);
        c.strokeStyle = 'rgba(150,112,72,.28)'; c.beginPath(); c.moveTo(0, y + 7 + k * 15); c.quadraticCurveTo(w / 2, y + 5 + k * 15 + k % 3, w, y + 8 + k * 15); c.stroke();
        for (let j = 0; j < 3; j++) { c.fillStyle = 'rgba(20,14,9,.5)'; c.fillRect((k * 151 + j * 173) % w, y + 3 + k * 15, 2, 13); }
      }
    }
    // 鉄の帯で板を押さえる。明るい木枠の格子にはしない。
    for (let x = 0; x < w; x += 128) {
      c.fillStyle = '#241e17'; c.fillRect(x, 0, 12, h);
      c.fillStyle = '#303034'; c.fillRect(x + 2, 0, 7, h);
      c.fillStyle = 'rgba(112,74,46,.3)'; c.fillRect(x + 2, 0, 2, h);
    }
    for (const y of [0, 84, 168, 248]) {
      c.fillStyle = '#241e17'; c.fillRect(0, y, w, 9);
      c.fillStyle = '#303034'; c.fillRect(0, y + 1, w, 6);
      c.fillStyle = 'rgba(112,74,46,.3)'; c.fillRect(0, y + 1, w, 1);
    }
    for (let k = 0; k < 24; k++) {
      const x = (k * 73) % w, y = (k * 41) % 220;
      c.fillStyle = 'rgba(108,65,32,.15)'; c.fillRect(x, y, 3, 12 + k % 15);
    }
    // 鋲の下の細い錆だれと、板ごとに残る煤。太い木枠を汚れで塗り潰さない。
    for (let r = 0; r < 4; r++) for (let k = 0; k < 8; k++) {
      const x = k * 64, y = r * 64;
      const soot = c.createLinearGradient(0, y + 6, 0, y + 56);
      soot.addColorStop(0, 'rgba(5,7,8,.25)'); soot.addColorStop(1, 'rgba(5,7,8,0)');
      c.fillStyle = soot; c.fillRect(x + 14, y + 6, 42, 50);
      for (const dx of [24, 40]) {
        const drip = c.createLinearGradient(0, y + 10, 0, y + 39);
        drip.addColorStop(0, 'rgba(129,77,39,.3)'); drip.addColorStop(1, 'rgba(129,77,39,0)');
        c.fillStyle = drip; c.fillRect(x + dx - 1, y + 10, 2, 22 + (r + k) % 8);
      }
      c.strokeStyle = 'rgba(142,133,108,.12)';
      c.beginPath(); c.moveTo(x + 16, y + 53); c.lineTo(x + 43 + k % 8, y + 51); c.stroke();
    }
    const wet = c.createLinearGradient(0, 150, 0, h);
    wet.addColorStop(0, 'rgba(6,16,20,0)'); wet.addColorStop(1, 'rgba(6,16,20,.65)');
    c.fillStyle = wet; c.fillRect(0, 150, w, h - 150);
  });
  // 楯板と総矢倉の外壁：鉄の箱に見せず、横に張った厚板（板張り）を鉄の帯金で押さえる。板ごとの色むら・木目・継ぎ目と鋲。
  const ports = make(256, 128, (c, w, h) => {
    c.fillStyle = '#3f3122'; c.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) {
      const y = r * 16, v = 78 + (r * 23) % 21;
      c.fillStyle = `rgb(${v + 14},${v - 2},${v - 22})`; c.fillRect(0, y + 1, w, 14);
      c.strokeStyle = 'rgba(150,116,76,.28)'; c.lineWidth = 1;
      for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(0, y + 4 + k * 4); c.bezierCurveTo(w * .3, y + 2 + k * 4 + r % 3, w * .7, y + 6 + k * 4, w, y + 4 + k * 4); c.stroke(); }
      c.fillStyle = 'rgba(20,14,9,.55)'; c.fillRect(0, y + 15, w, 1.4);
      c.fillStyle = 'rgba(20,14,9,.45)'; c.fillRect((r * 71) % w, y + 1, 1.5, 14);
      c.fillStyle = 'rgba(30,22,14,.22)'; c.fillRect((r * 43) % 200, y + 9, 40, 5);
    }
    const wet = c.createLinearGradient(0, 80, 0, h);
    wet.addColorStop(0, 'rgba(24,20,14,0)'); wet.addColorStop(1, 'rgba(24,20,14,.4)');
    c.fillStyle = wet; c.fillRect(0, 80, w, h - 80);
    for (let k = 0; k < 4; k++) {
      const x = k * 64 + 4;
      c.fillStyle = '#26282a'; c.fillRect(x, 0, 6, h);
      c.fillStyle = '#6b6862'; for (let y = 8; y < h; y += 16) { c.beginPath(); c.arc(x + 3, y, 1.4, 0, Math.PI * 2); c.fill(); }
    }
    for (let k = 0; k < 4; k++) {
      const x = k * 64 + 32;
      // 小さい矢狭間。縁の錆と暗い穴だけを残す。
      c.fillStyle = '#624334'; c.beginPath();
      if (k % 2) c.rect(x - 5, 51, 10, 17);
      else { c.moveTo(x, 49); c.lineTo(x + 7, 68); c.lineTo(x - 7, 68); c.closePath(); }
      c.fill(); c.fillStyle = '#050708'; c.beginPath();
      if (k % 2) c.rect(x - 3, 53, 6, 13);
      else { c.moveTo(x, 53); c.lineTo(x + 5, 66); c.lineTo(x - 5, 66); c.closePath(); }
      c.fill();
    }
  });
  // 黒褐色の板葺き。縦の継ぎ目と明るい押縁をキャンバスへまとめる。
  const roofBoards = make(256, 256, (c, w, h) => {
    c.fillStyle = '#302b24'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) {
      c.fillStyle = x % 64 ? '#393126' : '#332d25'; c.fillRect(x + 1, 0, 29, h);
      c.fillStyle = '#1e1b17'; c.fillRect(x, 0, 2, h);
      c.fillStyle = '#796044'; c.fillRect(x + 3, 0, 3, h);
      c.fillStyle = 'rgba(160,125,78,.35)'; c.fillRect(x + 3, 0, 1, h);
      for (let y = 13; y < h; y += 39) {
        c.fillStyle = 'rgba(20,18,15,.3)'; c.fillRect(x + 10, y, 1, 25);
      }
      // 長い板の継ぎ足しと木目。押縁の間だけに描き、葺き下ろす方向を残す。
      const joint = 55 + (x * 13) % 145;
      c.fillStyle = 'rgba(12,11,9,.65)'; c.fillRect(x + 7, joint, 23, 2);
      c.fillStyle = 'rgba(144,119,82,.22)'; c.fillRect(x + 7, joint + 2, 23, 1);
      c.strokeStyle = 'rgba(162,143,111,.16)';
      for (let k = 0; k < 3; k++) {
        c.beginPath(); c.moveTo(x + 11 + k * 6, 0);
        c.bezierCurveTo(x + 8 + k * 6, 80, x + 15 + k * 6, 180, x + 11 + k * 6, h); c.stroke();
      }
      const faded = c.createLinearGradient(0, 0, 0, h);
      faded.addColorStop(0, 'rgba(155,140,115,.12)'); faded.addColorStop(0.55, 'rgba(155,140,115,.04)');
      faded.addColorStop(1, 'rgba(9,13,12,.25)');
      c.fillStyle = faded; c.fillRect(x + 7, 0, 23, h);
    }
  });
  // 天守の上層は横板の小屋と分け、煤けた縦板にする。
  const upperBoards = make(128, 128, (c, w, h) => {
    c.fillStyle = '#504333'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      const v = (x * 7) % 19;
      c.fillStyle = `rgb(${74 + v},${61 + v},${45 + v})`; c.fillRect(x + 1, 0, 14, h);
      c.fillStyle = '#29251e'; c.fillRect(x, 0, 1, h);
      c.fillStyle = 'rgba(177,143,93,.2)'; c.fillRect(x + 2, 0, 1, h);
      for (let y = 7; y < h; y += 23) {
        c.fillStyle = 'rgba(25,22,17,.22)'; c.fillRect(x + 6 + y % 5, y, 1, 18);
      }
    }
  });
  // 総矢倉の外壁（一枚＝幅2m・高さ2m）：煤けた縦板の継ぎ目、腰の鉄板と鋲、梁の影、一間ごとの狭間。
  const cabinWall = make(256, 256, (c, w, h) => {
    c.fillStyle = '#2b241d'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) {
      const v = (x * 11) % 17;
      c.fillStyle = `rgb(${92 + v},${76 + v},${56 + v})`; c.fillRect(x + 1, 0, 30, h);
      c.fillStyle = '#120f0c'; c.fillRect(x, 0, 2, h);
      c.fillStyle = 'rgba(196,164,118,.35)'; c.fillRect(x + 2, 0, 2, h);
      c.strokeStyle = 'rgba(18,14,10,.35)';
      for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(x + 8 + k * 8, 0); c.bezierCurveTo(x + 5 + k * 8, 90, x + 12 + k * 8, 170, x + 8 + k * 8, h); c.stroke(); }
      const joint = 30 + (x * 7) % 90;
      c.fillStyle = 'rgba(10,8,6,.7)'; c.fillRect(x + 2, joint, 29, 2);
    }
    // 腰の鉄板（下の三分の一）。板ごとに色を変え、鋲と錆だれを付ける。
    for (let k = 0; k < 4; k++) {
      const x = k * 64, y = 170, v = 58 + (k * 5) % 11;
      c.fillStyle = `rgb(${v},${v},${v + 3})`; c.fillRect(x + 2, y, 60, h - y - 2);
      c.strokeStyle = '#0b0d0e'; c.lineWidth = 2; c.strokeRect(x + 2, y, 60, h - y - 2); c.lineWidth = 1;
      for (let i = 0; i < 4; i++) for (const yy of [y + 6, h - 8]) {
        const xx = x + 9 + i * 15;
        c.fillStyle = '#0b0d0e'; c.beginPath(); c.arc(xx, yy + 1, 2.4, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#6f7677'; c.beginPath(); c.arc(xx, yy, 1.6, 0, Math.PI * 2); c.fill();
      }
      const drip = c.createLinearGradient(0, y + 8, 0, h);
      drip.addColorStop(0, 'rgba(126,74,36,.35)'); drip.addColorStop(1, 'rgba(126,74,36,0)');
      c.fillStyle = drip; c.fillRect(x + 20 + k % 3 * 9, y + 8, 3, 50);
    }
    // 鉄板の上の縁が落とす影と、上の梁の下の影。
    let sh = c.createLinearGradient(0, 150, 0, 172); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.5)');
    c.fillStyle = sh; c.fillRect(0, 150, w, 22);
    sh = c.createLinearGradient(0, 0, 0, 40); sh.addColorStop(0, 'rgba(0,0,0,.55)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = sh; c.fillRect(0, 0, w, 40);
    // 狭間：一間（約1m）ごとに、角の窓と三角の窓を交互に。白木の縁と暗い穴。
    for (let k = 0; k < 2; k++) {
      const x = k * 128 + 64, y = 108;
      c.fillStyle = '#8a6c4a'; c.beginPath();
      if (k) c.rect(x - 11, y - 18, 22, 34); else { c.moveTo(x, y - 20); c.lineTo(x + 15, y + 16); c.lineTo(x - 15, y + 16); c.closePath(); }
      c.fill(); c.fillStyle = '#040505'; c.beginPath();
      if (k) c.rect(x - 7, y - 14, 14, 26); else { c.moveTo(x, y - 14); c.lineTo(x + 10, y + 12); c.lineTo(x - 10, y + 12); c.closePath(); }
      c.fill();
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x - 13, y + 17, 26, 6);
    }
  });
  const M = shipMats();
  IRONSHIP = { ...M,
    cabinWall: new THREE.MeshStandardMaterial({ map: cabinWall, roughness: 0.85, metalness: 0.05, side: THREE.DoubleSide }),
    hull: new THREE.MeshStandardMaterial({ map: armor, roughness: 0.66, metalness: 0.38, side: THREE.DoubleSide }),
    // 影の面でも鉄板の継ぎ目・鋲・狭間が読めるよう、同じ絵を弱く自ら光らせる（絵の読み出しは増やさない）。
    tate: new THREE.MeshStandardMaterial({ map: ports, emissiveMap: ports, emissive: 0x4a4a4a, roughness: 0.82, metalness: 0.05, side: THREE.DoubleSide }),
    tile: new THREE.MeshStandardMaterial({ map: roofBoards, roughness: 0.95 }),
    upperBoard: new THREE.MeshStandardMaterial({ map: upperBoards, roughness: 1, side: THREE.DoubleSide }),
    plaster: new THREE.MeshStandardMaterial({ map: shipTex().board, color: 0xbca483, roughness: 1 })
  };
  for (const mat of Object.values(IRONSHIP)) shipHaze(mat);
  return IRONSHIP;
}
// 竿側を原点に固定し、自由な端だけたわませる。遠い船も同じ小さな形を使う。
function shipFlagGeometry(w, h) {
  const geo = new THREE.PlaneGeometry(w, h, 3, 3), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + w / 2, y = p.getY(i), free = x / w;
    p.setXYZ(i, x, y - h * 0.035 * free * free, w * 0.18 * free * Math.sin(y / h * Math.PI * 2 + free * 2));
  }
  geo.computeVertexNormals();
  return geo;
}
// 船首と屋形の手前は九鬼の七曜、船尾は四つ連ねた織田木瓜。形と材質を全艘で共有する。
let SHIPFLAGS = null;
function addShipFlags(g, cx, z, y, halfWidth = 1.9, forwardZ = z, count = 5, self = false) {
  const R = rigParts(), D = R.dummy;
  if (!SHIPFLAGS) {
    const maps = [];
    for (let kind = 0; kind < 2; kind++) {
      const c = document.createElement('canvas'); c.width = 128; c.height = 256;
      const ctx = c.getContext('2d'); ctx.fillStyle = '#2b2621'; ctx.fillRect(0, 0, 128, 256);   // 11/1：紫がかった紺が青い味方の旗に見えた。墨染めの黒茶に
      // 墨染めのむら（一色の平らな布にしない）。一度だけ描く
      for (let k = 0; k < 40; k++) { ctx.fillStyle = `rgba(${k % 2 ? '70,58,44' : '12,10,8'},${0.06 + (k % 5) * 0.015})`; ctx.fillRect((k * 37) % 128 - 10, (k * 71) % 256 - 10, 30 + (k % 7) * 6, 24 + (k % 4) * 10); }
      for (let row = 0; row < (kind ? 4 : 1); row++) {
        ctx.save(); ctx.translate(64, kind ? 35 + row * 61 : 78);
        ctx.fillStyle = '#e3dfd3';
        if (!kind) {
          ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
          for (let i = 0; i < 6; i++) {
            const a = i * Math.PI / 3; ctx.beginPath(); ctx.arc(Math.cos(a) * 27, Math.sin(a) * 27, 9, 0, Math.PI * 2); ctx.fill();
          }
        } else {
          // 五つの窠と中央の唐花。書籍の絵を写さず、紋の輪郭を描く。
          for (const [radius, color] of [[19, '#e3dfd3'], [15, '#2b2621'], [12, '#e3dfd3']]) {
            ctx.fillStyle = color;
            for (let i = 0; i < 5; i++) {
              const a = i * Math.PI * 2 / 5 - Math.PI / 2;
              ctx.beginPath(); ctx.arc(Math.cos(a) * 9, Math.sin(a) * 9, radius * 0.62, 0, Math.PI * 2); ctx.fill();
            }
          }
          ctx.fillStyle = '#2b2621';
          for (let i = 0; i < 5; i++) {
            const a = i * Math.PI * 2 / 5;
            ctx.beginPath(); ctx.ellipse(Math.cos(a) * 5, Math.sin(a) * 5, 5, 2, a, 0, Math.PI * 2); ctx.fill();
          }
        }
        ctx.restore();
      }
      for (let x = 0; x < 128; x += 3) { ctx.fillStyle = 'rgba(230,220,199,.05)'; ctx.fillRect(x, 0, 1, 256); }
      const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; maps.push(map);
    }
    SHIPFLAGS = { geo: shipFlagGeometry(0.95, 2.6), mats: maps.map(map =>
      new THREE.MeshStandardMaterial({ map, roughness: 1, side: THREE.DoubleSide, transparent: true, depthWrite: false })) };
    // 船尾の狭い通路でも布で視界を塞がない。自船の既存の近距離処理が
    // 画素ごとに薄くし、遠い旗は元の濃さに戻す。二つの材質は全艘で共有する。
    for (const mat of SHIPFLAGS.mats) mat.userData.camNearSmooth = true;
  }
  // 欄干より内側に立つ旗竿は、欄干の高さで宙に止めず甲板まで通す。
  // 布の上辺を支える横木も同じ形・材質でまとめ、描く回数を増やさない。
  // 自船の旗竿は視点が通る舷の内側にある。舷の不透明材質へまとめず、
  // 布と同じ近距離の透かしを使う。全竿で材質を一つだけ共有する。
  if (self && !SHIPFLAGS.pole) {
    const mat = shipMats().dark.clone();
    mat.userData.camNearSmooth = true;
    mat.transparent = true; mat.depthWrite = false;
    SHIPFLAGS.pole = mat;
  }
  const poles = new THREE.InstancedMesh(R.pole, self ? SHIPFLAGS.pole : shipMats().dark, count * 2);
  const footY = DECK.y + 0.1, poleTop = y + 3.6;
  for (let j = 0; j < count; j++) {
    const i = count === 5 ? j : j * 2;
    // 五本目は屋形の前の左舷。四隅の旗だけにせず、軒と大筒の間へ置く。
    // 10/31：屋形の前（z2）では、西の舷で沖を肩越しに見る視点の一歩先に布が来て、右の三割を紺の幟が塞いだ。
    //   中の大筒（z0）の舳先側へ移し、肩越しの視点の後ろへ回す（本数・形は同じ）。
    const x = cx + (i === 4 ? -0.8 : i % 2 ? 1 : -1) * halfWidth;
    const zz = i === 4 ? z + (forwardZ - z) * (self ? 0.55 : 0.38) : i < 2 ? forwardZ : z;
    D.position.set(x, (footY + poleTop) / 2, zz); D.rotation.set(0, 0, 0); D.scale.set(1, poleTop - footY, 1); D.updateMatrix(); poles.setMatrixAt(j * 2, D.matrix);
    D.position.set(x + 0.475 * Math.SQRT1_2, y + 3.5, zz - 0.475 * Math.SQRT1_2);
    D.rotation.set(0, Math.PI / 4, -Math.PI / 2); D.scale.set(0.65, 1.09, 0.65); D.updateMatrix(); poles.setMatrixAt(j * 2 + 1, D.matrix);
    const flag = new THREE.Mesh(SHIPFLAGS.geo, SHIPFLAGS.mats[i < 2 || i === 4 ? 0 : 1]);
    flag.position.set(x, y + 2.2, zz); flag.rotation.y = Math.PI / 4; g.add(flag);
    if (self) (g.userData.kzSelfFlags || (g.userData.kzSelfFlags = [])).push({ flag, poles, j, x, z: zz });
  }
  g.add(poles);
}
// 舳先の大筒は姿だけ。操作する西舷の三門と任務の射界はそのまま。
function addBowGun(g, x, z, y, heading) {
  const gun = taihou(shipMats());
  const stand = new THREE.Mesh(rigParts().box, shipMats().dark);
  stand.scale.set(2.6, 0.65, 1.1); stand.position.set(0.3, -0.925, 0); gun.add(stand);
  // 台は水平に据え、筒と頬板だけを少し仰角にする。
  const axis = new THREE.Vector3(0, 0, 1), tilt = new THREE.Quaternion().setFromAxisAngle(axis, -0.16);
  for (const part of gun.children) if (part !== stand && part.position.y >= -0.3) {
    part.position.applyQuaternion(tilt);
    part.quaternion.premultiply(tilt);
  }
  compactShip(gun);
  gun.position.set(x, y, z); gun.rotation.y = heading; g.add(gun);
}
// 舷から張り出す船梁の木口。大船だけに並べ、低い毛利船と輪郭を分ける。
function addShipBeams(g, cx, hw, z0, z1, y, left = true, right = true) {
  const R = rigParts(), D = R.dummy, count = 12;
  const beams = new THREE.InstancedMesh(R.box, shipMats().wood, count * (Number(left) + Number(right)));
  let n = 0;
  for (const sd of [-1, 1]) if (sd < 0 ? left : right) for (let i = 0; i < count; i++) {
    D.position.set(cx + sd * (hw + 0.35), y, z0 + (z1 - z0) * i / (count - 1));
    D.rotation.set(0, 0, 0); D.scale.set(1.25, 0.3, 0.32); D.updateMatrix(); beams.setMatrixAt(n++, D.matrix);
  }
  beams.castShadow = beams.receiveShadow = true; g.add(beams);
}
// 自船だけに十個の備品。既存の箱形と木の材質を共有し、一回で描く。
// 縄・桶の丸みも少数の部品で作り、遠い供船には追加しない。
function addDeckStores(g, cx, hw, mastZ) {
  const R = rigParts(), parts = [];
  const timber = 0xb4a186, iron = 0x555964, rope = 0xd2bb91, water = 0x3c575b;
  const put = (x, y, z, sx, sy, sz, color, ry = 0, rz = 0) =>
    parts.push({ x: cx + x, y: DECK.y + .1 + y, z, sx, sy, sz, color, ry, rz });
  const ring = (x, y, z, radius, thick, color) => {
    for (let j = 0; j < 12; j++) {
      const a = j * Math.PI / 6;
      put(x + Math.cos(a) * radius, y, z + Math.sin(a) * radius,
        thick, thick, radius * .54, color, -a);
    }
  };
  for (const [x, z] of [[hw - .85, -9.5], [-.65, mastZ - .8]]) {
    for (const r of [.17, .26, .35]) ring(x, .05, z, r, .065, rope);
  }
  for (const [x, z] of [[-hw + .9, -11], [hw - .9, 10]]) {
    put(x, .08, z, .13, .13, 1.25, iron);
    put(x, .12, z + .22, .85, .12, .12, timber);
    for (const sd of [-1, 1]) {
      put(x + sd * .24, .08, z - .43, .58, .13, .12, iron, sd * .6);
      put(x + sd * .46, .08, z - .55, .22, .13, .26, iron, sd * .6);
    }
  }
  for (const [x, z] of [[hw - .75, -4.5], [.7, mastZ + .7]]) {
    put(x, .05, z, .5, .1, .5, timber);
    for (let j = 0; j < 8; j++) {
      const a = j * Math.PI / 4;
      put(x + Math.cos(a) * .27, .28, z + Math.sin(a) * .27, .09, .5, .23, timber, -a);
    }
    ring(x, .13, z, .28, .035, iron); ring(x, .43, z, .28, .035, iron);
    put(x, .38, z, .39, .025, .39, water);
  }
  for (const [x, z] of [[hw - .8, .5], [-hw + .85, 4.5]]) {
    put(x, .22, z, .65, .44, 1.15, timber);
    for (const dz of [-.4, .4]) put(x, .45, z + dz, .68, .045, .07, iron);
    for (let j = 0; j < 5; j++) {
      put(x - .22 + j * .11, .51, z, .025, .025, 1.35, rope);
      put(x - .22 + j * .11, .51, z + .58, .07, .045, .18, timber);
    }
  }
  for (const [x, z, tilt] of [[hw - .36, 3.2, -.18], [-hw + .36, -4.6, .18]]) {
    put(x, .6, z, .09, 1.2, .85, timber, 0, tilt);
    for (const y of [.25, .9]) put(x, y, z, .13, .09, .9, iron, 0, tilt);
  }
  const mesh = new THREE.InstancedMesh(R.box, shipMats().wood, parts.length), D = R.dummy;
  const color = new THREE.Color();
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]; D.position.set(p.x, p.y, p.z); D.rotation.set(0, p.ry, p.rz);
    D.scale.set(p.sx, p.sy, p.sz); D.updateMatrix(); mesh.setMatrixAt(i, D.matrix);
    mesh.setColorAt(i, color.setHex(p.color));
  }
  mesh.castShadow = mesh.receiveShadow = true; g.add(mesh);
}
// 本の木盾・竹束・縄掛けを船具へ応用した補完。自船の右舷だけに置く。
// 大筒の射界・接舷口・水桶・中央の甲板へは張り出さない。供船には細部を複製しない。
function addDeckBulwark(g, cx, hw) {
  const R = rigParts(), M = shipMats(), D = R.dummy;
  if (!R.wovenMat) {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
    const c = canvas.getContext('2d');
    c.fillStyle = '#a39167'; c.fillRect(0, 0, 128, 128);
    // 藁の撚りと縦の経糸。下端ほど濡れて暗く、四隅の縄は絵に含める。
    for (let y = 0; y < 128; y += 3) {
      c.fillStyle = y % 9 ? '#b3a077' : '#88764f'; c.fillRect(0, y, 128, 1);
    }
    for (let x = 4; x < 128; x += 12) {
      c.fillStyle = '#6d6044'; c.fillRect(x, 0, 1, 128);
      c.fillStyle = '#c5b48d';
      for (let y = 0; y < 128; y += 12) c.fillRect(x, y, 2, 6);
    }
    const wet = c.createLinearGradient(0, 70, 0, 128);
    wet.addColorStop(0, 'rgba(37,34,24,0)'); wet.addColorStop(1, 'rgba(37,34,24,.48)');
    c.fillStyle = wet; c.fillRect(0, 70, 128, 58);
    c.strokeStyle = '#d0b98d'; c.lineWidth = 3;
    for (const x of [9, 119]) {
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 26); c.lineTo(x - 5, 32);
      c.moveTo(x, 26); c.lineTo(x + 5, 32); c.stroke();
    }
    const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
    R.wovenMat = shipHaze(new THREE.MeshStandardMaterial({ map, roughness: 1, side: THREE.DoubleSide }));
    R.wovenGeo = new THREE.PlaneGeometry(1, 1, 4, 1);
    const p = R.wovenGeo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, .035 * Math.cos(p.getX(i) * Math.PI * 4));
    R.wovenGeo.computeVertexNormals();
  }
  const mats = new THREE.InstancedMesh(R.wovenGeo, R.wovenMat, 4);
  const bamboo = new THREE.InstancedMesh(R.pole, M.rope, 28);
  const ties = new THREE.InstancedMesh(R.sailTie, M.rope, 8);
  const color = new THREE.Color();
  for (let i = 0; i < 4; i++) {
    const z = -10 + i * 6;
    D.position.set(cx + hw - .17, DECK.y + .66, z);
    D.rotation.set(0, -Math.PI / 2, 0); D.scale.set(2.6, .95, 1);
    D.updateMatrix(); mats.setMatrixAt(i, D.matrix);
    // 七本の竹を束ね、切り口が分かる五角柱にする。幅は舷から半歩以内。
    for (let j = 0; j < 7; j++) {
      const a = j * Math.PI / 3;
      const dx = j === 6 ? 0 : Math.cos(a) * .12;
      const dz = j === 6 ? 0 : Math.sin(a) * .12;
      D.position.set(cx + hw - .38 + dx, DECK.y + .68, z + 1.7 + dz);
      D.rotation.set(0, j * .7, .045); D.scale.set(.84, 1.25 + (j % 3) * .06, .84);
      D.updateMatrix(); bamboo.setMatrixAt(i * 7 + j, D.matrix);
      bamboo.setColorAt(i * 7 + j, color.setHex(j % 2 ? 0xaaa17c : 0x8b9470));
    }
    for (let j = 0; j < 2; j++) {
      D.position.set(cx + hw - .38, DECK.y + .3 + j * .72, z + 1.7);
      D.rotation.set(Math.PI / 2, 0, 0); D.scale.set(.21, .21, .3);
      D.updateMatrix(); ties.setMatrixAt(i * 2 + j, D.matrix);
    }
  }
  mats.receiveShadow = bamboo.receiveShadow = ties.receiveShadow = true;
  g.add(mats, bamboo, ties);
}
// 冬の河口は背の低い枯れ葦。河道を避け、水際にだけ疎らに置く（岸の植生は推定）。
// 三枚の葉を一株にした形を共有。透過・影・風の更新を持たず、遠岸を一回で描く。
function addEstuaryReeds(scene) {
  const R = rigParts(), D = R.dummy;
  if (!R.reedGeo) {
    const v = [];
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3, x = Math.cos(a), z = Math.sin(a);
      v.push(-z * .09, 0, x * .09, z * .09, 0, -x * .09, x * .45, 1.1 + i * .2, z * .45);
    }
    R.reedGeo = new THREE.BufferGeometry();
    R.reedGeo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    R.reedGeo.computeVertexNormals();
    R.reedMat = shipHaze(new THREE.MeshStandardMaterial({ color: 0x968868, roughness: 1, side: THREE.DoubleSide }));
  }
  const reeds = new THREE.InstancedMesh(R.reedGeo, R.reedMat, 192);
  let n = 0;
  for (let i = 0; i < 192; i++) {
    const x = 222 + (i % 8) * 3.6 + Math.sin(i * 4.7) * 1.8;
    const z = -320 + Math.floor(i / 8) * 27 + Math.cos(i * 2.3) * 9;
    const y = height(x, z);
    if (y < .12 || y > 2.1) continue;
    D.position.set(x, y - .04, z); D.rotation.set(0, i * 2.4, 0);
    D.scale.setScalar(.65 + (i % 5) * .16); D.updateMatrix(); reeds.setMatrixAt(n++, D.matrix);
  }
  reeds.count = n; scene.add(reeds);
}
// 船梁から水際へ下りる太い肋材。箱形船腹の折れに沿わせ、艪とは直交する縦の並びにする。
function addHullRibs(g, cx, hw, z0, z1, top, bottom, left = true, right = true) {
  const R = rigParts(), D = R.dummy, count = 12;
  const ribs = new THREE.InstancedMesh(R.box, shipMats().dark, count * 2 * (Number(left) + Number(right)));
  const depth = top - bottom, ring = [[1, 0.22], [1, 0.55], [0.96, 0.78]];
  let n = 0;
  for (const sd of [-1, 1]) if (sd < 0 ? left : right) for (let i = 0; i < count; i++) {
    const z = z0 + (z1 - z0) * i / (count - 1);
    for (let j = 0; j < 2; j++) {
      const ax = cx + sd * (hw * ring[j][0] + 0.075), ay = top - depth * ring[j][1];
      const bx = cx + sd * (hw * ring[j + 1][0] + 0.075), by = top - depth * ring[j + 1][1];
      D.position.set((ax + bx) / 2, (ay + by) / 2, z);
      D.rotation.set(0, 0, Math.atan2(by - ay, bx - ax));
      D.scale.set(Math.hypot(bx - ax, by - ay) + 0.04, 0.18, 0.22);
      D.updateMatrix(); ribs.setMatrixAt(n++, D.matrix);
    }
  }
  ribs.castShadow = ribs.receiveShadow = true; g.add(ribs);
}
// 大筒を出す中央だけ垣立を低くし、筒口を前へ通す。
function bowGunWall(g, cx, z, halfWidth, y, h, M) {
  g.add(tateWall(cx - halfWidth, z, cx - 0.75, z, y, h, M),
    tateWall(cx + 0.75, z, cx + halfWidth, z, y, h, M));
  const sill = new THREE.Mesh(rigParts().box, M.wood);
  sill.scale.set(1.5, 0.55, 0.18); sill.position.set(cx, y + 0.275, z); g.add(sill);
}
// 櫓は一艘につき一つの描画。柄と水を押す平たい先を同じ形にまとめる。
let RIG = null;
function rigParts() {
  if (RIG) return RIG;
  const shaft = new THREE.BoxGeometry(0.055, 1, 0.055).toNonIndexed();
  const blade = new THREE.BoxGeometry(0.16, 0.28, 0.045).toNonIndexed(); blade.translate(0, -0.42, 0);
  const geo = new THREE.BufferGeometry();
  for (const key of ['position', 'normal', 'uv']) {
    const a = shaft.attributes[key], b = blade.attributes[key];
    const data = new Float32Array(a.array.length + b.array.length); data.set(a.array); data.set(b.array, a.array.length);
    geo.setAttribute(key, new THREE.BufferAttribute(data, a.itemSize));
  }
  shaft.dispose(); blade.dispose();
  const sail = new THREE.PlaneGeometry(1, 1, 8, 5);
  const a = sail.attributes.position;
  for (let i = 0; i < a.count; i++) a.setZ(i, 0.16 * Math.cos(a.getX(i) * Math.PI) * Math.cos(a.getY(i) * Math.PI));
  sail.computeVertexNormals();
  const cloth = shipHaze(new THREE.MeshStandardMaterial({ color: 0xd7c9a8, roughness: 1, side: THREE.DoubleSide }));
  // 帆布の縦の継ぎ目。外の素材を読まず小さな絵を共有する。
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const ctx = c.getContext('2d'); ctx.fillStyle = '#ded2b9'; ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#b5a88e'; for (let i = 0; i < 64; i += 8) ctx.fillRect(i, 0, 1, 64);
  cloth.map = new THREE.CanvasTexture(c); cloth.map.colorSpace = THREE.SRGBColorSpace;
  const fc = document.createElement('canvas'); fc.width = 32; fc.height = 128;
  const fg = fc.getContext('2d');
  // 輪郭のつながった白い帯ではなく、透ける小さな飛沫を散らす。
  // 11/17 クラウド kaito2：三十二粒・半径一画素では、縮んだ絵の段で粒が消え、舷の泡・航跡・舳先の波が水面にほとんど出なかった。
  //   中ほどに淡い泡の地（縁は透ける）を敷き、粒を増やして少し大きくする。白い一本の帯にはしない（縁は粒で切れ切れ）。
  { const gr = fg.createLinearGradient(0, 0, 32, 0); gr.addColorStop(0, 'rgba(226,239,234,0)'); gr.addColorStop(0.5, 'rgba(226,239,234,0.38)'); gr.addColorStop(1, 'rgba(226,239,234,0)'); fg.fillStyle = gr; fg.fillRect(0, 0, 32, 128); }
  for (let i = 0; i < 90; i++) {
    fg.fillStyle = `rgba(226,239,234,${0.3 + (i % 5) * 0.11})`;
    fg.beginPath(); fg.ellipse(5 + (i * 13 % 23), (i * 29 % 127), 1.2 + i % 3 * 0.7, 1.6 + i % 4 * 0.8, i * 0.7, 0, Math.PI * 2); fg.fill();
  }
  const foamMap = new THREE.CanvasTexture(fc); foamMap.colorSpace = THREE.SRGBColorSpace;
  const coilPoints = [];
  for (let i = 0; i <= 128; i++) {
    const a = i / 128 * Math.PI * 8, r = 0.055 + i / 128 * 0.32;
    coilPoints.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
  }
  const coil = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPoints), 128, 0.032, 8, false);
  RIG = { coil, coilShadow: new THREE.MeshBasicMaterial({ color: 0x241a10, transparent: true, opacity: 0.32, depthWrite: false }), oar: geo, sail, cloth,
    sailRoll: new THREE.CylinderGeometry(0.5, 0.5, 1, 8).rotateZ(Math.PI / 2), sailTie: new THREE.TorusGeometry(1, 0.09, 4, 8),
    box: new THREE.BoxGeometry(1, 1, 1), pole: new THREE.CylinderGeometry(0.06, 0.08, 1, 5), dummy: new THREE.Object3D(),
    foam: new THREE.PlaneGeometry(1, 1), foamMat: new THREE.MeshBasicMaterial({ map: foamMap, color: 0xc2d4d0, transparent: true, opacity: 0.26, depthWrite: false }) };
  return RIG;
}
function addOars(g, cx, hw, z0, z1, count, length, left = true, right = true, pivotY = 0.45, stern = 0) {
  const R = rigParts(), rows = [];
  for (let sd = -1; sd <= 1; sd += 2) if (sd < 0 ? left : right) for (let i = 0; i < count; i++) rows.push({ sd, z: z0 + (z1 - z0) * i / Math.max(1, count - 1) });
  const mesh = new THREE.InstancedMesh(R.oar, shipMats().wood, rows.length);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  // 11/30 kaito2 毎時（K399）：櫂の束は frustumCulled=false で、百十艘ぶんが画面の外・影の箱の外でも毎コマ影と本描きに一回ずつ描かれていた。
  //   櫂の動く範囲を包む球を一度決めて、画面と影の箱で外れる舟の櫂は描かない（動き・形は元のまま）
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, pivotY, (z0 + z1) / 2), Math.hypot(hw + length * 1.2, Math.abs(z1 - z0) / 2 + length, length) + 1);
  g.add(mesh); g.userData.rowing = { mesh, rows, cx, hw, length, pivotY, stern };
  animateRig(g, 0, true);
}
// 自船の柱だけ、目の近くと正面の数歩先では全体を薄くする。写真の視点でも効かせ、
// 画面の長方形で切り抜かない。柱ごとの材質は初めに一度だけ作って使い回す。
function nearShipPost(post, halfHeight) {
  const mat = post.material.clone();
  post.material = mat; post.userData.shipPostFade = true;
  mat.transparent = true; mat.userData.camNearSolid = true;
  post.onBeforeRender = (_renderer, _scene, camera) => {
    const e = post.matrixWorld.elements, p = camera.position;
    const dy = Math.max(0, Math.abs(p.y - e[13]) - Math.abs(e[5]) * halfHeight);
    let d = Math.hypot(p.x - e[12], dy, p.z - e[14]);
    // 近さだけでは、二、三歩先の柱が自分と敵を隠したまま残る。
    // 見ている線の四歩先まで測る。柱の外や背後の景色は元のまま。
    const v = camera.matrixWorld.elements, dx = e[12] - p.x, dz = e[14] - p.z;
    const horizontal = v[8] * v[8] + v[10] * v[10];
    const along = horizontal > 0.000001 ? Math.max(0, Math.min(4, -(dx * v[8] + dz * v[10]) / horizontal)) : 0;
    const viewY = p.y - v[9] * along;
    const viewDy = Math.max(0, Math.abs(viewY - e[13]) - Math.abs(e[5]) * halfHeight);
    d = Math.min(d, Math.hypot(dx + v[8] * along, viewDy, dz + v[10] * along));
    const k = Math.max(0, Math.min(1, (d - 0.35) / 0.9));
    mat.opacity = k * k * (3 - 2 * k); mat.depthWrite = k >= 1;
  };
  // 次の柱や影を描く時に、手前の柱の薄さを持ち越さない。
  post.onAfterRender = () => { mat.opacity = 1; mat.depthWrite = true; };
}
function addSail(g, z, width, height, y, furled = false, block = false) {
  const R = rigParts(), M = shipMats();
  const mast = new THREE.Mesh(R.pole, M.dark); mast.scale.y = y + height * 0.6; mast.position.set(0, mast.scale.y / 2, z); g.add(mast);
  if (block) nearShipPost(mast, 0.5);
  const yard = new THREE.Mesh(R.pole, M.wood); yard.scale.y = width + 0.7; yard.rotation.z = Math.PI / 2; yard.position.set(0, y + height / 2, z); g.add(yard);
  const cloth = new THREE.Mesh(furled ? R.sailRoll : R.sail, R.cloth);
  cloth.scale.set(width, furled ? 0.28 : height, furled ? 0.28 : width * 0.6);
  cloth.position.set(0, furled ? y + height / 2 - 0.18 : y, z); g.add(cloth);
  if (furled) {
    // 巻いた帆を横木へ縛る。四本の縄を一つにまとめ、他の船とも形を共有する。
    const ties = new THREE.InstancedMesh(R.sailTie, M.dark, 4), D = R.dummy;
    for (let i = 0; i < 4; i++) {
      D.position.set(width * (i / 3 - 0.5) * 0.8, cloth.position.y, z);
      D.rotation.set(0, Math.PI / 2, 0); D.scale.setScalar(0.15); D.updateMatrix(); ties.setMatrixAt(i, D.matrix);
    }
    g.add(ties);
  }
  g.userData.sail = cloth;
  if (block) for (const m of [mast, yard, cloth]) m.userData.camBlock = true;
}
// 11/14 K143（kaito 11/7「船が動かない・向きを変えられずカメラが跳ぶ」）：自船を本当に進ませ、舵で向きを変える。
//   甲板・兵・敵船の筋書きは甲板の座標のまま。岸・葦・遠い陸・海底・遠山と海の模様を、自船の位置と向きの逆に動かして見せる
//   （一つの行列を物ごとに掛けるだけ。新しい形は作らない）。向きの変わりは一秒に 0.12rad まで、舵の切りも一秒かけて効く＝視点は跳ばない
const _sailM = new THREE.Matrix4(), _shipT = new THREE.Matrix4();
const SHIP_SPEED = K1213KZ ? 1.0 : 0.4, SHIP_TURN = K1213KZ ? 0.2 : 0.12;
function onHelm(rt) {
  const F = rt.flags, u = rt.player.u;
  return !!F.ship && u.alive && !F.ending && Math.abs((u.pos.y ?? 0) - DECK.y) < 0.8 && Math.hypot(u.pos.x - HELM.x, u.pos.z - HELM.z) < 1.6;
}
function shipSail(rt, dt) {
  const F = rt.flags, sh = F.ship;
  if (!sh || !dt) return;
  const p = rt.player, u = p.u;
  const atHelm = onHelm(rt);
  const want = atHelm ? Math.max(-1, Math.min(1, -(p.inX || 0))) : 0;
  if (atHelm && Math.abs(p.inX || 0) > 0.2) {
    // 舵を握る間は足を舵に留める（左右の押しは舵へ回る）
    u.pos.x += (HELM.x - u.pos.x) * Math.min(1, dt * 6); u.pos.z += (HELM.z - u.pos.z) * Math.min(1, dt * 6);
    if (!F.helmSaid) { F.helmSaid = true; rt.say('楫取', '舵をゆっくり切れ！', 3); }
  }
  // 舵の効きは一秒かけて寄る。手を放せば舵は戻る
  sh.rate += (want * SHIP_TURN - sh.rate) * Math.min(1, dt * 1.2);
  const h0 = sh.head, x0 = sh.x, z0 = sh.z;
  sh.head += sh.rate * dt;
  // 進む向きは甲板の舳先（-z）。海の座標では (-sinH, -cosH)
  const v = S.reduceMotion ? SHIP_SPEED * 0.5 : SHIP_SPEED;
  sh.x -= Math.sin(sh.head) * v * dt; sh.z -= Math.cos(sh.head) * v * dt;
  if (F.tiller) F.tiller.rotation.z = -sh.rate / SHIP_TURN * 0.5;
  // 海の座標 → 甲板の座標：R(-H)・T(-P)
  _sailM.makeRotationY(-sh.head).multiply(_shipT.makeTranslation(-sh.x, 0, -sh.z));
  for (const s of F.scenery || []) {
    s.o.matrixAutoUpdate = false;
    s.o.matrix.copy(_sailM).multiply(s.m0);
    s.o.matrixWorldNeedsUpdate = true;
  }
  if (rt.world.mountains) rt.world.mountains.rotation.y = -sh.head;
  // 空（雲）も遠山と同じだけ回す。雲が止まって陸だけ回ると、船が回って見えなかった（11/14 iMac九の連番）
  if (rt.world.sky) rt.world.sky.rotation.y = -sh.head;
  if (F.waterU) { F.waterU.shipPos.value.set(sh.x, sh.z); F.waterU.shipHead.value = sh.head; }
  seaShift(rt, h0 - sh.head, x0 - sh.x, z0 - sh.z, sh.head);
}
// 11/18 クラウド持ち主（gate4 写真・中と終の四方で沖に船が一艘も無い）：自船が毎秒半歩ほど進む分だけ沖の船団が後ろへずれ（seaShift）、
//   五百六十秒には五十四艘が三百三十〜四百九十歩＝霧（360）の外へ消えていた。大将船が崩れるまでは、毛利の船団も櫓で包む持ち場へ付いて来る。
function seaKeep(m, home, dt) {
  const dx = home.x - m.position.x, dz = home.z - m.position.z, d = Math.hypot(dx, dz);
  if (d < 0.5) return;
  const k = Math.min(d, dt * Math.max(0.9, SHIP_SPEED * 2.2)) / d;
  m.position.x += dx * k; m.position.z += dz * k;
}
// 11/15 K143（iMac三十五）：毛利の船団・供の船は海の上の物。自船が進み向きを変えた分だけ、甲板の座標で逆に動かす
//   （p' = R(H−H')·p + R(−H')·(P−P')）。接舷した舟と板を渡る兵は自船に付いたまま。動かした後は船殻の当たりで押し戻す（貫通しない）
const _seaProxy = { x: 0, z: 0, m: null, big: true, bumpAt: undefined };
function seaShift(rt, a, px, pz, head) {
  if (Math.abs(a) < 1e-7 && Math.abs(px) < 1e-7 && Math.abs(pz) < 1e-7) return;
  const F = rt.flags, ca = Math.cos(a), sa = Math.sin(a), ch = Math.cos(-head), shh = Math.sin(-head);
  const tx = px * ch + pz * shh, tz = -px * shh + pz * ch;
  const mv = (o) => { const x = o.x, z = o.z; o.x = x * ca + z * sa + tx; o.z = -x * sa + z * ca + tz; };
  const seen = F._seaSeen || (F._seaSeen = new Set());
  seen.clear();
  for (const list of [F.boats, F.seaShips, F.escorts]) for (const b of list || []) {
    if (seen.has(b)) continue; seen.add(b);
    // 自船に横付けした舟（生きて接舷中）は甲板の座標のまま
    if (b.landed && b.alive && !b.damageStage) continue;
    mv(b);
    // 11/21 クラウド持ち主（act bot 二本とも 612〜680秒：沖の舟の乗り手24人が (10〜97,499→505) で場の端を越え、端へ戻されては跳んだ）：
    //   自船の動きに合わせて海を回すと、沖の舟が場の端（moveLim 500）の外へ流れる。舟ごと端の八歩内に留める（霞の向こうで見えない所）
    const edge = (rt.world?.def?.moveLim || 500) - 8;
    if (Math.abs(b.x) > edge) b.x = Math.sign(b.x) * edge;
    if (Math.abs(b.z) > edge) b.z = Math.sign(b.z) * edge;
    b.m.position.x = b.x; b.m.position.z = b.z; b.m.rotation.y += a;
    if (b.homeX !== undefined) { const x = b.homeX, z = b.homeZ; b.homeX = x * ca + z * sa + tx; b.homeZ = -x * sa + z * ca + tz; if (b.t) mv(b.t); }
    if (b.alive && !b.landed && F.escorts?.includes(b) === false) stopShipOverlap(rt, b);
  }
  const P = _seaProxy;
  const mesh = (m, big) => {
    if (!m) return;
    P.x = m.position.x; P.z = m.position.z; mv(P);
    m.position.x = P.x; m.position.z = P.z; m.rotation.y += a;
    P.m = m; P.big = big; P.bumpAt = m.userData.bumpAt; stopShipOverlap(rt, P); m.userData.bumpAt = P.bumpAt;
  };
  for (const m of F.far || []) if (!m.userData.departed) mesh(m, false);
  for (const m of F.mass || []) mesh(m, false);
  mesh(F.whiteShip, true);
  for (const e of F.escorts || []) { P.x = e.x; P.z = e.z; P.m = e.m; P.big = true; P.bumpAt = e.bumpAt; stopShipOverlap(rt, P); e.x = P.x; e.z = P.z; e.bumpAt = P.bumpAt; }
  if (F.distantFleet) { const g = F.distantFleet; P.x = g.position.x; P.z = g.position.z; mv(P); g.position.x = P.x; g.position.z = P.z; g.rotation.y += a; }
}

function addWake(g, hw, length) {
  // 舟ごとの四枚を描かず、海の泡の一括描画へ寸法を渡す。
  g.userData.waterHull = { hw, length, x: g.position.x, z: g.position.z, ready: false };
}

// 船と海の霞を同じ距離にそろえる。陸戦の百四十メートルの白幕は使わない。
// 他の戦で使う元の材質は変えず、船用の複製を一度だけ作って共有する。
const SEA_HAZE_MATS = new WeakMap();
function shipSeaHaze(g) {
  const material = source => {
    if (source.userData.seaHaze) return source;
    let mat = SEA_HAZE_MATS.get(source);
    if (!mat) {
      mat = source.clone(); mat.userData.seaHaze = true;
      const compile = source.onBeforeCompile, key = source.customProgramCacheKey();
      mat.onBeforeCompile = function (shader, renderer) {
        compile.call(this, shader, renderer);
        shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', `
          #ifdef USE_FOG
            float seaHaze = smoothstep(150.0, 360.0, length(vFogOff));
            gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, seaHaze);
          #endif
        `);
      };
      mat.customProgramCacheKey = () => key + '-sea-haze';
      SEA_HAZE_MATS.set(source, mat);
    }
    return mat;
  };
  g.traverse(o => {
    if (o.isMesh && !o.userData.shipPostFade) o.material = Array.isArray(o.material) ? o.material.map(material) : material(o.material);
  });
  return g;
}

// 海は一枚のまま。空色の小さな環境絵は準備時だけ作り、反射用の場面は描かない。
function seaMaterial(rt) {
  const W = rt.world, faces = [];
  for (let i = 0; i < 6; i++) {
    const c = document.createElement('canvas'); c.width = c.height = 16;
    const g = c.getContext('2d'), grad = g.createLinearGradient(0, 0, 0, 16);
    grad.addColorStop(0, W.skyMat.uniforms.top.value.getStyle());
    grad.addColorStop(1, rt.scene.fog.color.getStyle()); g.fillStyle = grad; g.fillRect(0, 0, 16, 16); faces.push(c);
  }
  const env = new THREE.CubeTexture(faces); env.colorSpace = THREE.SRGBColorSpace; env.needsUpdate = true;
  const mat = new THREE.MeshStandardMaterial({ map: shipTex().sea, roughness: 0.32, metalness: 0,
    envMap: env, envMapIntensity: 0.38 });
  const U = { waterTime: { value: 0 }, waterWind: { value: new THREE.Vector2(WIND_STATE.dirX, WIND_STATE.dirZ) }, shipFlow: { value: 0 }, shipPos: { value: new THREE.Vector2() }, shipHead: { value: 0 } };
  rt.flags.waterU = U;
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, U);
    shader.vertexShader = 'varying vec3 vWaterWorld;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvWaterWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = `uniform float waterTime, shipFlow, shipHead; uniform vec2 waterWind, shipPos; varying vec3 vWaterWorld;
      // 11/14 K143：甲板の座標から海の座標へ（自船の向き shipHead だけ回し、自船の位置 shipPos だけずらす）
      vec2 shipToSea(vec2 d) { float c = cos(shipHead), s = sin(shipHead); return shipPos + vec2(d.x * c + d.y * s, -d.x * s + d.y * c); }
      vec2 waterUV(vec2 p) { return vec2(dot(p, waterWind), dot(p, vec2(-waterWind.y, waterWind.x))); }
      ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      // 11/8 critic60（kaito「船が動いていない」）：自船の進みの分だけ、海の模様を艫の方へ流す（船の床は動かさない）
      vec2 waterP = waterUV(shipToSea(vWaterWorld.xz) + vec2(0.0, shipFlow));
      // 大きく緩い流れで模様をずらし、同じ白線が遠くまで整列するのを防ぐ。
      vec2 waterDrift = vec2(sin(waterP.y * 0.071 + waterP.x * 0.023),
        sin(waterP.x * 0.063 - waterP.y * 0.037)) * 2.8;
      vec2 fineUV = (waterP + waterDrift) * (80.0 / 2000.0) - vec2(waterTime * 0.009, waterTime * 0.002);
      vec2 broadUV = mat2(0.8, 0.6, -0.6, 0.8) * waterP * (23.0 / 2000.0) - vec2(waterTime * 0.004, -waterTime * 0.0015) + 0.37;
      vec4 fineWater = texture2D(map, fineUV), broadWater = texture2D(map, broadUV);
      diffuseColor *= mix(fineWater, broadWater, 0.32);
    `);
    // 小波の法線は画素で求める。遠い頂点を細分化せず、太陽の反射が細かくほどける。
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', `
      #include <normal_fragment_begin>
      // 二方向の等間隔の波だけでは、遠くまで畝のような反射が並ぶ。
      // 波の向きと間隔を崩し、細かい波は画素より小さくなる前に弱める。
      float swellPhase = waterP.x * 1.13 + waterP.y * 0.37 - waterTime * 1.3
        + sin(waterP.y * 0.31 + waterP.x * 0.19) * 2.3;
      float ripplePhase = waterP.y * 2.73 - waterP.x * 1.21 - waterTime * 1.9
        + sin(waterP.x * 0.57 + waterP.y * 0.23) * 1.7;
      float swell = cos(swellPhase) * 0.06 / (1.0 + fwidth(swellPhase) * 2.0);
      // 10/30：平らな板に見えた。十数メートルの長いうねりを足し、背の側を暗く・風上の面を明るく塗り分ける。
      float bigPhase = waterP.x * 0.17 + waterP.y * 0.06 - waterTime * 0.55 + sin(waterP.y * 0.045 + waterP.x * 0.02) * 1.6;
      float big = cos(bigPhase) * 0.085 / (1.0 + fwidth(bigPhase) * 2.0);
      float ripple = cos(ripplePhase) * 0.028 / (1.0 + fwidth(ripplePhase) * 2.0);
      float crossWave = cos(waterP.x * 0.53 - waterP.y * 0.67 + waterTime * 0.8) * 0.022;
      vec2 slope = waterWind * (swell + big + ripple * 0.35 + crossWave)
        + vec2(-waterWind.y, waterWind.x) * (ripple - swell * 0.3 - crossWave * 0.6);
      normal = normalize(mat3(viewMatrix) * vec3(-slope.x, 1.0, -slope.y));
      // 風の筋：うねりの山に沿って切れ切れの白い筋と、風の当たる広い面の照り・凪いだ暗い面。
      // 遠くで画素より細くなる筋は fwidth で弱め、縞のちらつきにしない。
      float streakFade = 1.0 / (1.0 + fwidth(swellPhase) * 5.0);
      float breakUp = smoothstep(0.35, 0.95, sin(waterP.y * 0.19 + waterP.x * 0.043 + sin(waterP.x * 0.09) * 2.4));
      float crest = smoothstep(0.84, 0.98, cos(swellPhase)) * breakUp * streakFade;
      float slick = sin(waterP.x * 0.011 + waterP.y * 0.017 + sin(waterP.y * 0.006) * 3.0) * sin(waterP.y * 0.013 - waterP.x * 0.008);
      diffuseColor.rgb *= 0.9 + 0.2 * smoothstep(-0.6, 0.6, slick);
      diffuseColor.rgb *= 0.6 + 0.55 * (0.5 + 0.5 * sin(bigPhase)) * (0.8 + 0.4 * smoothstep(-0.5, 0.5, sin(swellPhase * 0.5)));
      // 10/30：うねりの山の白が、手前で長く曲がった一筆の線に見えた。波の絵の細かな筋で切れ切れの泡にし、薄くする。
      float speck = smoothstep(0.3, 0.55, texture2D(map, waterP * 0.045 + 0.13).g);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.8, 0.8), crest * 0.3 * speck);
    `);
    // 照り：風の当たる面だけ水面を滑らかにし、日の筋を細かく切って光らせる。
    shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      float glint = sin(waterP.x * 0.011 + waterP.y * 0.017 + sin(waterP.y * 0.006) * 3.0) * sin(waterP.y * 0.013 - waterP.x * 0.008);
      roughnessFactor = mix(roughnessFactor * 1.25, roughnessFactor * 0.55, smoothstep(-0.4, 0.6, glint));
    `);
    // 船と同じ霧の式を使う。海だけ青く残して、沖の船を白い切り絵にしない。
    // 共通の霧は雲の時計と見通しを分けて読み、高さと日の向きもそろえる。
  };
  mat.customProgramCacheKey = () => 'kizugawa-water-9';
  const dispose = rt.dispose;
  rt.dispose = function () { env.dispose(); mat.dispose(); this.flags.sea.geometry.dispose(); this.flags.foam.dispose(); this.flags.foam.material.dispose(); dispose.call(this); };
  return mat;
}

// 舷の両側の細かな飛沫と、進んだ後ろの航跡。同じ一回の描画を使う。
const _wakeTint = new THREE.Color();
// 12/12 重さ（持ち主 kizugawa・CALLERS=setFromEuler の二番の呼び元）：泡と船底の陰は皆「x を -90度に寝かせ z だけ回す・厚み1」の板。
//   D.rotation.set→四元数→compose を経ず、同じ行列を入れ物へ直に書く（値は同じ・?k1212rot=0 で前）
function foamPut(mesh, i, D, x, y, z, rz, sx, sy) {
  if (!K1212ROT) { D.position.set(x, y, z); D.rotation.set(-Math.PI / 2, 0, rz); D.scale.set(sx, sy, 1); D.updateMatrix(); mesh.setMatrixAt(i, D.matrix); return; }
  _foamP.x = x; _foamP.y = y; _foamP.z = z;
  instEulerXYZ(mesh.instanceMatrix.array, i * 16, _foamP, -Math.PI / 2, 0, rz, sx, sy, 1);
}
const _foamP = { x: 0, y: 0, z: 0 };
function updateSeaFoam(rt, t) {
  const F = rt.flags, D = rigParts().dummy;
  let n = 0, ns = 0;
  for (const g of F.waterShips) {
    const h = g.userData.waterHull, x = g.position.x, z = g.position.z;
    const dx = h.ready ? x - h.x : 0, dz = h.ready ? z - h.z : 0, distance = Math.hypot(dx, dz);
    h.x = x; h.z = z; h.ready = true;
    if (!g.visible || g.position.y < -0.65 || Math.hypot(x - rt.camera.position.x, z - rt.camera.position.z) > 150) continue;
    const a = g.rotation.y, sn = Math.sin(a), cs = Math.cos(a), half = h.length * .5;
    if (F.waterShade && ns < 96) {
      foamPut(F.waterShade, ns++, D, x, .2, z, a, h.hw * 2 + 5, h.length + 7);
    }
    for (let side = 0; side < 2; side++) {
      const pulse = S.reduceMotion ? 0 : Math.sin(t * 1.6 + side * 2 + x * .07) * .12;
      // 舷に打ち寄せる泡：胴に沿う細い帯と、少し外の切れた帯の二重（水に浸かった胴に見せる）
      for (let k = 0; k < 2 && n < F.foam.instanceMatrix.count - 8; k++) {
        const lx = (side ? 1 : -1) * (h.hw + .12 + k * .55);
        foamPut(F.foam, n, D, x + lx * cs, .14 + pulse * .15, z - lx * sn, a, k ? .5 - pulse : .8 + pulse, h.length * (k ? .6 : .88)); F.foam.setColorAt(n++, _wakeTint.setScalar(k ? .7 : 1));
      }
    }
    if (distance > .015 && !S.reduceMotion && n < F.foam.instanceMatrix.count - 11) {
      // 10/30：航跡が白い一筆に見えた。艫の泡は四つに切って後ろほど広く・暗く（薄れる）し、両舷へ開く八の字の筋を足す。
      const ux = dx / distance, uz = dz / distance, trail = Math.min(18, 5 + distance * 35), seg = trail / 4, a2 = Math.atan2(ux, uz);
      for (let k = 0; k < 4; k++) {
        const back = half + seg * (k + .5), wob = Math.sin(t * .9 + k * 1.7 + x * .05) * .25 * k;
        foamPut(F.foam, n, D, x - ux * back + uz * wob, .3 - k * .02, z - uz * back - ux * wob, a2 + Math.sin(k * 2.3 + t * .4) * .08, h.hw * (.7 + k * .55), seg * 1.15);
        F.foam.setColorAt(n++, _wakeTint.setScalar(1 - k * .24));
      }
      for (let sd = -1; sd <= 1; sd += 2) {   // 12/12 重さ：毎コマ舟ごとの [-1, 1] の作り捨てをやめる（同じ順）
        const ang = a2 + sd * .36, len = trail * .9, ox = Math.sin(ang), oz = Math.cos(ang);
        foamPut(F.foam, n, D, x - ux * half * .6 - ox * len * .5, .28, z - uz * half * .6 - oz * len * .5, ang, .5, len);
        F.foam.setColorAt(n++, _wakeTint.setScalar(.55));
      }
      // 11/17 クラウド kaito2（司令塔の名指し：小早の舳先の引き波）：漕ぎ進む舟の舳先に水の割れが無く、艫の航跡だけが引かれて
      //   舟が水の上を滑る板に見えた。舳先で白く立つ波頭と、そこから両舷へ八の字に開く短い引き波を足す（同じ泡の一括描画・一舟三枚）。
      const bx = x + ux * half, bz = z + uz * half, push = Math.min(1, distance * 40);
      foamPut(F.foam, n, D, bx + ux * .25, .32, bz + uz * .25, a2, h.hw * (1.2 + push * .5), .9 + push * .6);
      F.foam.setColorAt(n++, _wakeTint.setScalar(1.25));
      for (let sd = -1; sd <= 1; sd += 2) {   // 12/12 重さ：毎コマ舟ごとの [-1, 1] の作り捨てをやめる（同じ順）
        const ang = a2 + sd * .62, len = 2.5 + push * 4.5, ox = Math.sin(ang), oz = Math.cos(ang);
        foamPut(F.foam, n, D, bx - ox * len * .5, .3, bz - oz * len * .5, ang, .55, len);
        F.foam.setColorAt(n++, _wakeTint.setScalar(.95));
      }
    }
  }
  F.foam.count = n; F.foam.instanceMatrix.needsUpdate = true;
  if (F.waterShade) { F.waterShade.count = ns; F.waterShade.instanceMatrix.needsUpdate = true; }
  if (F.foam.instanceColor) F.foam.instanceColor.needsUpdate = true;
}
// K738 12/01：木津川口の波の頂点（update から出した。中身は前と同じ）
function seaWaveTick(F, pa, na, cnt, motionT) {
  // 11/21 K564 クラウド 木津川口の持ち主：頂点ごとの三角関数（4225点×8回）を、場所だけで決まる sin・cos を一度だけ覚えて
  // 時刻の分を加法定理で足す形にした（波の形は同じ・update の自分の時間の一番だった）。
  let P = F.seaPre;
  if (!P || P.length !== cnt * 7) {
    P = F.seaPre = new Float32Array(cnt * 7);
    for (let i = 0; i < cnt; i++) {
      const x = pa[i * 3], z = -pa[i * 3 + 1], A = x * 0.075 + z * 0.045, B = z * 0.12 + .6 * Math.sin(x * .041), C = x * .19 - z * .093, o = i * 7;
      P[o] = Math.sin(A); P[o + 1] = Math.cos(A); P[o + 2] = Math.sin(B); P[o + 3] = Math.cos(B); P[o + 4] = Math.sin(C); P[o + 5] = Math.cos(C); P[o + 6] = Math.cos(x * .041);
    }
  }
  const sa = Math.sin(motionT * 0.9), ca = Math.cos(motionT * 0.9), sb = Math.sin(motionT * 1.2), cb = Math.cos(motionT * 1.2), sc = Math.sin(motionT * 1.5), cc = Math.cos(motionT * 1.5);
  for (let i = 0, o = 0, j = 0; i < cnt; i++, o += 7, j += 3) {
    const sinA = P[o] * ca + P[o + 1] * sa, cosA = P[o + 1] * ca - P[o] * sa;
    const sinB = P[o + 2] * cb - P[o + 3] * sb, cosB = P[o + 3] * cb + P[o + 2] * sb;
    const sinC = P[o + 4] * cc + P[o + 5] * sc, cosC = P[o + 5] * cc - P[o + 4] * sc;
    pa[j + 2] = 0.14 * sinA + 0.065 * sinB + .035 * sinC;
    const nx = -0.0105 * cosA - .001599 * P[o + 6] * cosB - .00665 * cosC, ny = 0.0063 * cosA + 0.0078 * cosB - .003255 * cosC, inv = 1 / Math.sqrt(nx * nx + ny * ny + 1);
    na[j] = nx * inv; na[j + 1] = ny * inv; na[j + 2] = inv;
  }
}
// 12/12 重さ（持ち主 kizugawa・perf-cpu-prof CALLERS=setFromEuler：一番の呼び元は櫂の D.rotation.set〈一艘十数本×数百艘・毎コマ〉）：
//   位置・XYZ の角・大きさから、three の makeRotationFromEuler（XYZ）と compose と同じ行列を、四元数を経ずに入れ物の配列へ直に書く（値は同じ）
function instEulerXYZ(te, o, p, rx, ry, rz, sx, sy, sz) {
  const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), ce = Math.cos(rz), f = Math.sin(rz);
  const ae = a * ce, af = a * f, be = b * ce, bf = b * f;
  te[o] = c * ce * sx; te[o + 1] = (af + be * d) * sx; te[o + 2] = (bf - ae * d) * sx; te[o + 3] = 0;
  te[o + 4] = -c * f * sy; te[o + 5] = (ae - bf * d) * sy; te[o + 6] = (be + af * d) * sy; te[o + 7] = 0;
  te[o + 8] = d * sz; te[o + 9] = -b * c * sz; te[o + 10] = a * c * sz; te[o + 11] = 0;
  te[o + 12] = p.x; te[o + 13] = p.y; te[o + 14] = p.z; te[o + 15] = 1;
}
function animateRig(g, t, rowing) {
  const r = g.userData.rowing, R = rigParts(), D = R.dummy;
  if (r) {
    for (let i = 0; i < r.rows.length; i++) {
      // 11/6 fixc0823（critic60「櫂が止まったまま」）：漕がない船も、うねりに合わせて櫂を少し動かして船を留める。
      let rx, ry, rz;
      const o = r.rows[i], beat = rowing ? Math.sin(t * 1.7 + o.z * 0.055) : S.reduceMotion ? 0 : 0.3 * Math.sin(t * 0.7 + o.z * 0.03);
      if (r.stern) {
        // 鉄甲船は上端を舷へ固定し、先を艫へ流して水中へ下ろす。船首の向きが逆でも同じ並び。
        const angle = 0.9 + beat * 0.06, sweep = r.stern * (0.22 + beat * 0.08), half = r.length * 0.5;
        rx = 0; ry = -o.sd * sweep; rz = o.sd * angle;
        D.position.set(r.cx + o.sd * (r.hw + half * Math.sin(angle) * Math.cos(sweep)),
          r.pivotY + 0.65 - half * Math.cos(angle), o.z + half * Math.sin(angle) * Math.sin(sweep));
      } else {
        D.position.set(r.cx + o.sd * (r.hw + r.length * 0.28), r.pivotY, o.z);
        // 漕がない船は櫂を水面へ寝かせる（立てた櫂が船を支える脚に見え、船が水の上に浮いて見えた）
        rx = beat * 0.2; ry = o.sd * beat * 0.2; rz = o.sd * (rowing ? 1.05 + beat * 0.08 : 1.36 + beat * 0.03);
      }
      if (K1212ROT) instEulerXYZ(r.mesh.instanceMatrix.array, i * 16, D.position, rx, ry, rz, r.length * 0.4, r.length, r.length * 0.4);
      else { D.rotation.set(rx, ry, rz); D.scale.set(r.length * 0.4, r.length, r.length * 0.4); D.updateMatrix(); r.mesh.setMatrixAt(i, D.matrix); }
    }
    r.mesh.instanceMatrix.needsUpdate = true;
  }
  if (g.userData.sail) { const sl = g.userData.sail, ry = 0.24 + Math.sin(t * 0.8 + g.position.x * 0.02) * 0.08, rx = Math.sin(t * 1.1) * 0.025;
    if (K1212ROT) sl.rotation.set(rx, ry, sl.rotation.z); else { sl.rotation.y = ry; sl.rotation.x = rx; } }   // 12/12 重さ：帆の向きも一度の set で（四元数の作り直しを二度→一度）
  if (g.userData.wakes) for (const m of g.userData.wakes) m.visible = rowing;
}
const K1212ROT = !/[?&]k1212rot=0(&|$)/.test(globalThis.location?.search || '');
const K1212SPL = !/[?&]k1212spl=0(&|$)/.test(globalThis.location?.search || '');
const K1212RIG = !/[?&]k1212rig=0(&|$)/.test(globalThis.location?.search || '');
function floatShip(g, t, rowing, heavy = false) {
  const phase = t + g.position.x * 0.03 + g.position.z * 0.025;
  g.position.y = (heavy ? 0.08 : 0.16) * Math.sin(phase);
  // 12/12 重さ（持ち主 kizugawa・perf-cpu-prof：setFromEuler・onRotationChange が上位）：傾きの x と z を別々に入れると、舟ごとに毎コマ四元数を二度作り直していた。
  //   一度の set で同じ値を入れる（向き y はそのまま・見た目は同じ）。?k1212rot=0 で前
  const rx = Math.sin(phase * 0.8) * (heavy ? 0.005 : 0.018), rz = Math.sin(phase * 0.9 + 1) * (heavy ? 0.008 : 0.028);
  if (K1212ROT) g.rotation.set(rx, g.rotation.y, rz);
  else { g.rotation.x = rx; g.rotation.z = rz; }
  // 12/12 重さ（持ち主 kizugawa）：本人の大船（原点）から四十五m より遠い舟（沖の船団の大半）は、櫂（一艘十数本の行列）と帆の揺れを一コマおきに動かす
  //   （櫂は四秒ほどで一漕ぎのゆるい動きなので一秒十五回でも滑らか。うねりの上下・傾きは毎コマのまま）。?k1212rig=0 で前
  if (K1212RIG && g.position.x * g.position.x + g.position.z * g.position.z > 2025 && ((g.userData.rigTick = (g.userData.rigTick | 0) + 1) & 1)) return;
  animateRig(g, t, rowing);
}

// 胴の形：長さ方向に輪切りを並べてつなぐ。zA＝舳先の尖り、zB＝艫、hw(z)＝その所の半幅、top(z)＝舷の上の高さ
function loftHull(zA, zB, hwAt, topAt, bottomY, n = 18, boxy = false) {
  const pos = [], uv = [], idx = [];
  const ring = boxy ? [[1, 0], [1, 0.55], [0.96, 0.78], [0.65, 1]] : [[1, 0], [0.97, 0.45], [0.82, 0.78], [0.55, 1]];   // [半幅の割, 上から下への割]
  const rows = [];
  for (let i = 0; i <= n; i++) {
    const z = zA + (zB - zA) * i / n, hw = hwAt(z), ty = topAt(z);
    const r = [];
    for (const sd of [-1, 1]) for (let k = 0; k < ring.length; k++) {
      const [fw, fy] = ring[k];
      r.push(pos.length / 3); pos.push(sd * hw * fw, ty + (bottomY - ty) * fy, z); uv.push(z / 2, (ty - (ty + (bottomY - ty) * fy)) / 1.0);
    }
    rows.push(r);
  }
  const K = ring.length;
  for (let i = 0; i < n; i++) {
    const a = rows[i], b = rows[i + 1];
    for (let k = 0; k < K - 1; k++) {
      // 外から見える向きに巻く。内向きだと手前の舷が消え、上屋だけが海に浮いて見える。
      idx.push(a[k], a[k + 1], b[k], b[k], a[k + 1], b[k + 1]);
      idx.push(a[K + k], b[K + k], a[K + k + 1], b[K + k], b[K + k + 1], a[K + k + 1]);
    }
    // 船底
    idx.push(a[K - 1], a[2 * K - 1], b[K - 1], b[K - 1], a[2 * K - 1], b[2 * K - 1]);
  }
  // 舳先の木口も閉じ、波の間から船体の内側が透けないようにする。
  const front = rows[0];
  for (let k = 0; k < K - 1; k++) idx.push(front[k], front[K + k], front[k + 1], front[K + k], front[K + k + 1], front[k + 1]);
  // 艫の板（平らな戸立て）
  const e = rows[n];
  for (let k = 0; k < K - 1; k++) idx.push(e[k], e[k + 1], e[K + k], e[K + k], e[k + 1], e[K + k + 1]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// 船首・船尾は横幅で鉄板を割り付ける。側面と頂点を分け、端で鋲が縦線へ潰れるのを防ぐ。
function ironHullUV(source, topAt, bottomY) {
  const geo = source.toNonIndexed(); source.dispose();
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i += 3) {
    const end = Math.abs(p.getZ(i) - p.getZ(i + 1)) < 0.001 && Math.abs(p.getZ(i) - p.getZ(i + 2)) < 0.001;
    for (let k = i; k < i + 3; k++) {
      uv.setXY(k, (end ? p.getX(k) : p.getZ(k)) / 8, (p.getY(k) - bottomY) / (topAt(p.getZ(k)) - bottomY));
    }
  }
  return geo;
}
// 箱の面の uv を寸法（m）に合わせる。鉄板の絵（一枚 1m・横 4 枚・縦 2 枚）が大きな面で一枚に伸びず、
// 継ぎ目・鋲・狭間が一間ごとに並ぶ。準備時に一度だけ。
function plateBox(w, h, d, v0 = 0, v1 = h / 2) {
  return cabinWallUV(new THREE.BoxGeometry(w, h, d), v0, v1, 4, 2);
}

// 楯板の一枚（a→b の線に沿って、高さ h）。狭間の絵が 1m ごとに並ぶよう uv を長さに合わせる
const TATE_GEO = new Map();
function tateWall(ax, az, bx, bz, y0, h, M) {
  const L = Math.hypot(bx - ax, bz - az);
  // 11/29（K564）：同じ長さ・高さの板は形を使い回す（遠い舟の束が舟の形ごとに一つになるよう、まとめの印を揃える）
  const tk = L.toFixed(3) + '|' + h.toFixed(3);
  let g = TATE_GEO.get(tk);
  if (!g) { g = new THREE.PlaneGeometry(L, h); const uvs = g.attributes.uv; for (let i = 0; i < uvs.count; i++) uvs.setX(i, uvs.getX(i) * L / 4); TATE_GEO.set(tk, g); }
  const m = new THREE.Mesh(g, M.tate);
  m.position.set((ax + bx) / 2, y0 + h / 2, (az + bz) / 2);
  m.rotation.y = Math.atan2(bx - ax, bz - az) - Math.PI / 2;
  const wall = new THREE.Group(); wall.add(m); wall.userData.tateWall = true;
  const R = rigParts(), cap = new THREE.Mesh(R.box, M === IRONSHIP ? M.black : M.wood);
  cap.scale.set(L, 0.12, 0.18); cap.position.set(m.position.x, y0 + h, m.position.z); cap.rotation.y = m.rotation.y; wall.add(cap);
  const count = Math.ceil(L / 1.5), posts = new THREE.InstancedMesh(R.box, M.wood, count + 1), D = R.dummy;
  for (let i = 0; i <= count; i++) {
    D.position.set(ax + (bx - ax) * i / count, y0 + h / 2, az + (bz - az) * i / count);
    D.rotation.set(0, 0, 0); D.scale.set(0.1, h, 0.1); D.updateMatrix(); posts.setMatrixAt(i, D.matrix);
  }
  // 船縁の細い綱。柱と同じ高さに張り、兵の足元を横切らせない。
  const rope = new THREE.Mesh(R.pole, M.rope); rope.scale.set(0.45, L, 0.45);
  rope.position.set(m.position.x, y0 + h - 0.18, m.position.z);
  rope.rotation.set(Math.PI / 2, 0, -Math.atan2(bx - ax, bz - az));
  wall.add(posts, rope); return wall;
}
// 屋根。「高」の鉄甲船は板葺き、上層は切妻。軒の四隅は少し反らせる。
const SHIP_ROOFS = new Map();
function hipRoof(w, d, h, M, gabled = false) {
  const g = new THREE.Group();
  // 10/31 採点「手本の木の船の屋根」：毛利・織田の木の船も、角錐の一枚でなく板葺きの寄棟・切妻（押縁の並ぶ白木の板）にする（手本 01.jpg）。
  const iron = true, plain = M !== IRONSHIP;
  let body;
  if (iron) {
    // 上辺を狭めて長い棟を通す。切妻は棟を妻側の端まで延ばす。
    const key = `${w}/${d}/${h}/${gabled}`;
    let roof = SHIP_ROOFS.get(key);
    if (!roof) {
      roof = new THREE.BoxGeometry(w, h, d);
      const p = roof.attributes.position, uv = roof.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        if (p.getY(i) > 0) { p.setX(i, Math.sign(p.getX(i)) * 0.1); p.setZ(i, Math.sign(p.getZ(i)) * d * (gabled ? 0.5 : 0.22)); }
        // 押縁は棟と平行にせず、棟から軒へ下ろす。幅八十センチほどごとに並べる。
        uv.setXY(i, p.getZ(i) / 6.4, (p.getX(i) + w / 2) / w);
      }
      roof.computeVertexNormals(); SHIP_ROOFS.set(key, roof);
    }
    body = new THREE.Mesh(roof, plain ? M.roofWood : M.tile);
  } else {
    body = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.72, h, 4, 1), M.tile);
    body.rotation.y = Math.PI / 4; body.scale.set(w, 1, d);
  }
  body.position.y = h / 2; g.add(body);
  if (iron) {
    // 板葺きの押縁は棟から軒へ下がり、先だけ起きる。共有する箱を一度に描く。
    // 既存の屋根面より少し上へ載せ、遠い供船も同じ形を使う。
    const R = rigParts(), D = R.dummy, count = Math.max(2, Math.floor(d / 0.8));
    const ribs = new THREE.InstancedMesh(R.box, M.wood, (count + 1) * 6);
    let n = 0;
    for (let i = 0; i <= count; i++) {
      const z = -d / 2 + 0.12 + (d - 0.24) * i / count;
      // 寄棟の端は妻側の斜面に合わせて高さを落とす。
      const peak = gabled ? h : h * Math.min(1, (d / 2 - Math.abs(z)) / (d * 0.28));
      for (const sd of [-1, 1]) for (let j = 0; j < 3; j++) {
        const a = j / 3, b = (j + 1) / 3;
        const ax = sd * w / 2 * a, bx = sd * w / 2 * b;
        const ay = Math.min(peak, h * (1 - a)) + 0.045 + 0.14 * a ** 6;
        const by = Math.min(peak, h * (1 - b)) + 0.045 + 0.14 * b ** 6;
        D.position.set((ax + bx) / 2, (ay + by) / 2, z);
        D.rotation.set(0, 0, Math.atan2(by - ay, bx - ax));
        D.scale.set(Math.hypot(bx - ax, by - ay) + 0.025, 0.07, 0.075);
        D.updateMatrix(); ribs.setMatrixAt(n++, D.matrix);
      }
    }
    ribs.castShadow = ribs.receiveShadow = true; g.add(ribs);
  }
  if (iron && gabled) {
    const key = `妻/${w}/${h}`;
    let face = SHIP_ROOFS.get(key);
    if (!face) {
      face = new THREE.PlaneGeometry(w * 0.94, h * 0.94);
      const p = face.attributes.position, uv = face.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        if (p.getY(i) > 0) p.setX(i, 0);
        uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
      }
      face.computeVertexNormals(); SHIP_ROOFS.set(key, face);
    }
    const R = rigParts();
    for (const sz of [-1, 1]) {
      const panel = new THREE.Mesh(face, M.upperBoard || M.board);
      panel.position.set(0, h / 2, sz * (d / 2 + 0.012)); panel.rotation.y = sz < 0 ? Math.PI : 0; g.add(panel);
      for (const sx of [-1, 1]) {
        const barge = new THREE.Mesh(R.box, M.wood);
        barge.scale.set(Math.hypot(w / 2, h), 0.14, 0.18);
        barge.position.set(sx * w / 4, h / 2, sz * (d / 2 + 0.08));
        barge.rotation.z = -sx * Math.atan2(h, w / 2); g.add(barge);
      }
      const post = new THREE.Mesh(R.box, M.wood);
      post.scale.set(0.16, h * 0.86, 0.14); post.position.set(0, h * 0.43, sz * (d / 2 + 0.04)); g.add(post);
      const tie = new THREE.Mesh(R.box, M.wood);
      tie.scale.set(w * 0.94, 0.16, 0.3); tie.position.set(0, h * 0.13, sz * (d / 2 + 0.09)); g.add(tie);
      for (const sx of [-1, 1]) {
        const stud = new THREE.Mesh(R.box, M.wood);
        stud.scale.set(0.12, h * 0.42, 0.18); stud.position.set(sx * w * 0.23, h * 0.33, sz * (d / 2 + 0.05)); g.add(stud);
        const end = new THREE.Mesh(R.box, M.wood);
        end.scale.set(0.28, 0.2, 0.45); end.position.set(sx * w * 0.23, h * 0.13, sz * (d / 2 + 0.24)); g.add(end);
      }
    }
  }
  const eave = new THREE.Mesh(new THREE.BoxGeometry(w * 1.02, 0.12, d * 1.02), M.dark); eave.position.y = 0.02; g.add(eave);
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(iron ? 0.28 : Math.max(0.2, (w - d) * 0.5 + 0.3), 0.18, iron ? d * (gabled ? 1.02 : 0.48) : 0.22), iron ? M.tile : M.plaster); ridge.position.y = h + 0.02; g.add(ridge);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.12), M.dark); c.position.set(sx * w * 0.5, 0.12, sz * d * 0.5); c.rotation.y = sx * sz * Math.PI / 4; c.rotation.z = sx * 0.35; g.add(c); }
  return g;
}

// 近くで見る屋形の柱・板目・窓格子・軒。箱の形と材質を共有し、準備時にまとめて描く。
function cabinDetails(g, cx, cz, w, d, y, h, front = true, boards = true) {
  const R = rigParts(), M = shipMats(), timber = [], seams = [], panes = [];
  const part = (list, x, yy, z, sx, sy, sz) => list.push([x, yy, z, sx, sy, sz]);
  for (const sd of [-1, 1]) {
    const x = cx + sd * (w / 2 + 0.04), z = cz + sd * (d / 2 + 0.04);
    for (const q of [-1, 1]) part(timber, x, y + h / 2, cz + q * (d / 2 - 0.12), 0.18, h, 0.18);
    for (const yy of [y + 0.12, y + h - 0.12]) {
      part(timber, x, yy, cz, 0.16, 0.16, d + 0.3);
      if (front) part(timber, cx, yy, z, w + 0.3, 0.16, 0.16);
    }
    // 屋根を支える軒桁と短い垂木。歩く通り道には張り出さない。
    part(timber, x, y + h, cz, 0.22, 0.18, d + 0.6);
    if (front) part(timber, cx, y + h, z, w + 0.6, 0.18, 0.22);
    for (let zz = -d / 2 + 0.3; zz < d / 2; zz += 0.7) part(timber, x, y + h - 0.08, cz + zz, 0.6, 0.1, 0.09);
    if (boards) for (let yy = 0.3; yy < h - 0.2; yy += 0.28) {
      part(seams, x, y + yy, cz, 0.025, 0.025, d - 0.25);
      if (front) part(seams, cx, y + yy, z, w - 0.25, 0.025, 0.025);
    }
    if (front && !boards) {
      // 上層は大きな格子窓ではなく、縦板の柱間に細い暗い窓を一つずつ開ける。
      for (const side of [true, false]) {
        const span = side ? d : w, bays = Math.max(2, Math.floor(span / 1.5));
        for (let i = 0; i < bays; i++) {
          const q = -span / 2 + (i + 0.5) * span / bays;
          const px = side ? x : cx + q, pz = side ? cz + q : z;
          part(panes, px, y + h * 0.58, pz, side ? 0.065 : 0.24, h * 0.38, side ? 0.24 : 0.065);
          const post = -span / 2 + (i + 1) * span / bays;
          part(timber, side ? x : cx + post, y + h / 2, side ? cz + post : z, 0.14, h, 0.14);
        }
      }
      continue;
    }
    const wy = y + h * 0.66, wh = Math.min(0.6, h * 0.34), ww = Math.min(1.8, d * 0.4);
    part(panes, x, wy, cz, 0.06, wh, ww);
    for (const q of [-1, 0, 1]) part(timber, x + sd * 0.06, wy + q * wh / 2, cz, 0.09, 0.06, ww + 0.12);
    for (let i = 0; i <= 6; i++) part(timber, x + sd * 0.06, wy, cz - ww / 2 + ww * i / 6, 0.09, wh + 0.1, 0.045);
    if (front) {
      const fw = Math.min(1.5, w * 0.45);
      part(panes, cx, wy, z, fw, wh, 0.06);
      for (const q of [-1, 0, 1]) part(timber, cx, wy + q * wh / 2, z + sd * 0.06, fw + 0.12, 0.06, 0.09);
      for (let i = 0; i <= 6; i++) part(timber, cx - fw / 2 + fw * i / 6, wy, z + sd * 0.06, 0.045, wh + 0.1, 0.09);
    }
  }
  for (const [parts, mat] of [[timber, M.wood], [seams, M.dark], [panes, M.black]]) {
    if (!parts.length) continue;
    const mesh = new THREE.InstancedMesh(R.box, mat, parts.length), D = R.dummy;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i]; D.position.set(p[0], p[1], p[2]); D.rotation.set(0, 0, 0); D.scale.set(p[3], p[4], p[5]); D.updateMatrix(); mesh.setMatrixAt(i, D.matrix);
    }
    mesh.castShadow = mesh.receiveShadow = true; g.add(mesh);
  }
}

// 総矢倉の外壁の uv を寸法に合わせる（横は tileW メートルで一枚、縦は v0→v1）。準備時だけ書き換える。
function cabinWallUV(geo, v0 = 0, v1 = 1, tileW = 2, tileD = tileW) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  geo.computeBoundingBox();
  const b = geo.boundingBox, hy = b.max.y - b.min.y || 1;
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i));
    if (ny > 0.5) uv.setXY(i, p.getX(i) / tileW, p.getZ(i) / tileD);
    else uv.setXY(i, (nx > 0.5 ? p.getZ(i) : p.getX(i)) / tileW, v0 + (v1 - v0) * (p.getY(i) - b.min.y) / hy);
  }
  uv.needsUpdate = true;
  return geo;
}

// 鉄甲船の船体。castle：true の船（プレイヤーの乗る中央の船）だけ、矢倉を一段上げて床（floors.js）を張り、
// 毛利の船団の並び（持ち場の前、南西の沖の四十〜八十歩の扇）。味方の安宅船・供船・先手の小早の周りは空ける。一度だけ求める。
let FRONT_FLEET = null;
function frontFleet() {
  if (FRONT_FLEET) return FRONT_FLEET;
  const ox = -3, oz = 2, fx = -0.66, fz = 0.75, rx = 0.75, rz = 0.66;
  const keep = [[-40, 56, 16], [-2, 98, 16], [-58, 80, 10], [-20, 122, 10], [-28, 0, 12], [-42, 0, 12], [-85, 26, 10], [-52, -16, 10], [-64, 20, 10]];
  const out = [];
  for (let row = 0; row < 5 && out.length < 35; row++) {
    const d = 46 + row * 11;
    for (let k = 0; k < 13 && out.length < 35; k++) {
      const a = (-0.95 + k * (1.9 / 12)) + (row % 2) * 0.07;
      const x = ox + (fx * Math.cos(a) + rx * Math.sin(a)) * d, z = oz + (fz * Math.cos(a) + rz * Math.sin(a)) * d;
      if (keep.some(([kx, kz, r]) => Math.hypot(x - kx, z - kz) < r) || out.some(([qx, qz]) => Math.hypot(x - qx, z - qz) < 9)) continue;
      out.push([x, z]);
    }
  }
  return (FRONT_FLEET = out);
}
// 梯子で上がれる「小さな城」にする（甲板・上甲板・矢倉・階段）。outL・outR：左右の舷に楯板と櫂を付ける
// 西の舷で沖の船団を肩越しに見る視点の置き場（本人から：内へ一歩半・舳先へ一歩半。向きは南西の沖）
// 11/1：総矢倉の前の角が肩越しの線を塞ぐ所（大筒の脇の z6 あたり）では、視点が本人の真上へ寄り甲板と大筒の尻だけを見下ろした。
//   塞がれない後ろの候補（舷に沿って艫から舳先側へ三歩半）へ順に移し、沖の船団と艫の斬り合いを正面に入れる。
const KZ_SEA_TRY = [{ x: 2.1, z: -2.1 }, { x: 1.2, z: -3 }, { x: 0.3, z: -3.5 }, { x: -0.4, z: -3.2 }];
const _kzEye = new THREE.Vector3(), _kzTry = new THREE.Vector3();
function kzClearBack(rt, p, pos, list) {
  _kzEye.set(p.x, p.y + 1.58, p.z);
  for (const o of list) {
    _kzTry.set(p.x + o.x, pos.y, p.z + o.z);
    if (_kzTry.x < DECK.x0 + 0.3) continue;
    if (rt.world.cameraBlockFraction?.(_kzEye, _kzTry) == null) { pos.x = _kzTry.x; pos.z = _kzTry.z; return true; }
  }
  return false;
}
const KZ_SEA_BACK = KZ_SEA_TRY[0];   // 10/30：一・九歩では足を収めるために真下を覗き、艫の斬り合いが上で切れた。三歩へ引く
const KZ_MELEE_LOOK = { x: -4.2, z: 11.5, y: DECK.y + 1.5 };
const YAG_Y = DECK.y + 1.6;   // 矢倉（上甲板）の床の高さ
// 11/19 クラウド k365-cloud-03：総矢倉の脇の通路で、壁よけに通路に沿って引く長さ（前は一・六m で、視点が本人の真上近くから見下ろした）。高さと向きの決まりは変えず、引く長さだけ
const KZ_PASS_PULL = 2.4, KZ_PASS_PULL2 = KZ_PASS_PULL * KZ_PASS_PULL;
function hull(W, cx, z0, z1, w, castle, outL = true, outR = true) {
  const high = true, M = ironShipMats();
  const g = new THREE.Group();
  g.userData.noFreeze = true;
  const hw0 = w / 2;
  // 舳先（-z）は六メートルで細る。「高」は幅を残し、舷を水平にして箱形を強める。
  const hwAt = (z) => hw0 * (z < z0 ? (high ? 0.55 : 0.18) + (high ? 0.45 : 0.82) * Math.sqrt(Math.max(0, (z - (z0 - 6)) / 6)) : z > z1 - 3 ? 1 - (z - (z1 - 3)) * 0.04 : 1);
  const topAt = (z) => DECK.y + 0.25 + (!high && z < z0 ? 1.4 * ((z0 - z) / 6) ** 2 : 0);
  const body = new THREE.Mesh(loftHull(z0 - 6, z1, hwAt, topAt, -2.6, 22, high), M.hull);
  const hp = body.geometry.attributes.position, hu = body.geometry.attributes.uv;
  if (high) body.geometry = ironHullUV(body.geometry, topAt, -2.6);
  else for (let i = 0; i < hp.count; i++) hu.setY(i, 1 - hu.getY(i) / (topAt(hp.getZ(i)) + 2.6));
  body.position.x = cx; g.add(body);
  // 舷の上の楯板（狭間の並ぶ鉄張りの垣立）：外の舷と、舳先・艫の端。大筒の所は筒口のぶん空ける
  const TH = 1.25;
  const gaps = (zA, zB) => {
    if (!outL) return [[zA, zB]];
    const out = []; let s = zA;
    for (const c of CANNONS) { if (c.z - 1.1 > s && c.z - 1.1 < zB) { out.push([s, c.z - 1.1]); s = c.z + 1.1; } }
    out.push([s, zB]); return out;
  };
  // 10/31 点付け「甲板が箱の壁」：本人の立つ船の西の舷（沖の毛利の船団の側）は、肩越しの視点より低い欄干の高さにする。
  //   絵は上の部分（狭間と笠木）を切り取って縮めない。ほかの船と東の舷は今の高さのまま。
  const TL = castle ? 0.72 : TH;
  if (outL) for (const [a, b] of gaps(z0 + 1, z1)) {
    const wall = tateWall(cx - hw0 + 0.05, a, cx - hw0 + 0.05, b, DECK.y, TL, M);
    if (TL < TH) { wall.children[0].geometry = wall.children[0].geometry.clone(); const uv = wall.children[0].geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (1 - uv.getY(i)) * TL / TH); }
    g.add(wall);
  }
  if (outR) g.add(tateWall(cx + hw0 - 0.05, z1, cx + hw0 - 0.05, z0 + 1, DECK.y, TH, M));
  if (castle) {
    // 乗り移る所は見た目も開け、屋形の脇の通り道へそろえる。
    g.add(tateWall(cx - hw0 + 0.1, z1 - 0.05, cx + SOUTH_X - 1.1, z1 - 0.05, DECK.y, TH, M),
      tateWall(cx + SOUTH_X + 1.1, z1 - 0.05, cx + hw0 - 0.1, z1 - 0.05, DECK.y, TH, M));
  } else g.add(tateWall(cx - hw0 + 0.1, z1 - 0.05, cx + hw0 - 0.1, z1 - 0.05, DECK.y, TH, M));
  // 舳先の楯板（尖りに沿って二枚）と、舳先の水押（みよし）の太い木
  const bowHalf = high ? hwAt(z0 - 5.4) : 0;
  g.add(tateWall(cx - hwAt(z0 + 1), z0 + 1, cx - bowHalf, z0 - 5.4, topAt(z0 + 1) - 0.25, TH, M), tateWall(cx + bowHalf, z0 - 5.4, cx + hwAt(z0 + 1), z0 + 1, topAt(z0 + 1) - 0.25, TH, M));
  if (high) bowGunWall(g, cx, z0 - 5.4, bowHalf, DECK.y, TH, M);
  { const st = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.4, 0.6), M.dark); st.position.set(cx, topAt(z0 - 6) - 1.6, z0 - 6.1); st.rotation.x = 0.35; g.add(st); }
  // 甲板の板（船の床）と継ぎ目
  const deck = new THREE.Mesh(new THREE.BoxGeometry(w - 0.4, 0.3, z1 - z0 - 0.4), M.deck);
  deck.position.set(cx, DECK.y - 0.05, (z0 + z1) / 2); g.add(deck);
  const deckUV = (geo, offsetX, offsetZ) => {
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i,
      (pos.getX(i) + offsetX - cx) / (w - .4) + .5,
      1 - (pos.getZ(i) + offsetZ - z0 + 5.4) / (z1 - z0 + 5.4));
  };
  deckUV(deck.geometry, cx, (z0 + z1) / 2);
  // 四角い甲板の先も、舳先の楯板まで板で塞ぐ。船体の上面は元の形では開いている。
  const bowG = new THREE.BufferGeometry(), bowW = hw0 - 0.2;
  bowG.setAttribute('position', new THREE.Float32BufferAttribute([
    cx - bowW, DECK.y + 0.1, z0 + 0.2,
    cx + bowW, DECK.y + 0.1, z0 + 0.2,
    cx + bowHalf, DECK.y + 0.1, z0 - 5.4,
    cx - bowHalf, DECK.y + 0.1, z0 - 5.4,
  ], 3));
  bowG.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, high ? 0.75 : 0.5, 0.75, 0.25, 0.75], 2));
  bowG.setIndex(high ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]); bowG.computeVertexNormals();
  deckUV(bowG, 0, 0);
  g.add(new THREE.Mesh(bowG, M.deck));
  // 継ぎ目は板目の絵にまとめる。太い十本の縞を重ねない。
  // 丸い縄を四周に巻く。板の上面は DECK.y + 0.1。低画質でも接地の影を残す。
  { const R = rigParts(), D = R.dummy;
    // 消火用の四つの桶は口を開け、水面を縁より下へ置く。同じ形を使い回す。
    if (!R.bucket) {
      R.bucket = new THREE.LatheGeometry([[0, -.35], [.3, -.35], [.34, .35], [.29, .35], [.26, -.28], [0, -.28]]
        .map(([r, y]) => new THREE.Vector2(r, y)), 12);
      R.bucketBand = new THREE.TorusGeometry(1, .045, 4, 12).rotateX(Math.PI / 2);
      R.bucketWater = new THREE.CircleGeometry(.28, 12).rotateX(-Math.PI / 2);
      R.bucketWaterMat = new THREE.MeshStandardMaterial({ color: 0x3c575b, roughness: .3 });
    }
    const buckets = new THREE.InstancedMesh(R.bucket, M.board, 4);
    const bands = new THREE.InstancedMesh(R.bucketBand, M.rope, 8);
    const water = new THREE.InstancedMesh(R.bucketWater, R.bucketWaterMat, 4);
    buckets.castShadow = buckets.receiveShadow = bands.castShadow = true;
    for (let i = 0; i < 4; i++) {
      const sd = i % 2 ? 1 : -1, zz = WATER[i].z;
      const x = cx + WATER[i].x;
      D.position.set(x, DECK.y + .4, zz); D.rotation.set(0, 0, 0); D.scale.set(1, 1, 1);
      D.updateMatrix(); buckets.setMatrixAt(i, D.matrix);
      for (let j = 0; j < 2; j++) {
        D.position.y = DECK.y + .2 + j * .4; D.scale.setScalar(.31 + j * .023);
        D.updateMatrix(); bands.setMatrixAt(i * 2 + j, D.matrix);
      }
      D.position.y = DECK.y + .55; D.scale.set(1, 1, 1);
      D.updateMatrix(); water.setMatrixAt(i, D.matrix);
      const rope = new THREE.Mesh(R.coil, M.rope);
      rope.position.set(cx + sd * (hw0 - 0.65), DECK.y + 0.138, zz + 1.1); rope.castShadow = rope.receiveShadow = true;
      const shadow = new THREE.Mesh(R.coil, R.coilShadow); shadow.scale.set(1.12, 0.04, 1.12);
      shadow.position.set(rope.position.x, DECK.y + 0.103, rope.position.z); g.add(shadow, rope);
    }
    g.add(buckets, bands, water);
  }
  if (high && castle) addDeckStores(g, cx, hw0, z0 + 11);
  addOars(g, cx, hw0, z0 + 6, z1 - 4, high ? 22 : 14, 7, outL, outR, high ? 1.55 : 0.45, high ? 1 : 0);
  addShipBeams(g, cx, hw0, z0 + 2, z1 - 2, DECK.y - 1.1, outL, outR);
  addHullRibs(g, cx, hw0, z0 + 2, z1 - 3, topAt(z0), -2.6, outL, outR);
  // 戦う時は帆を巻き上げ、甲板と大筒の射界を空ける。
  addSail(g, z0 + 11, w * 0.48, 7, 9, true, castle);
  if (castle) {
    const cabinStart = g.children.length;
    // 矢倉（一段上がった上甲板。床柱を四隅に立てて持ち上げる＝階下から見上げる形）
    const yagW = w * 0.45, yagL = 7, yz = z1 - 4;
    const postH = YAG_Y - DECK.y;
    // 床下の柱は共通の室内の柱へつなぎ、近接表示で視界を空ける。
    // 板壁・床とは材質を分け、形は四本で共有する。
    const postGeo = new THREE.BoxGeometry(0.3, postH, 0.3);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, M.dark);
      post.position.set(cx + sx * (yagW / 2 - 0.2), DECK.y + postH / 2, yz + sz * (yagL / 2 - 0.2)); g.add(post);
      nearShipPost(post, postH / 2);
    }
    // 床下の囲い（板張り）と床
    for (const sd of [-1, 1]) { const sk = new THREE.Mesh(new THREE.BoxGeometry(0.12, postH, yagL), M.board); sk.position.set(cx + sd * (yagW / 2 - 0.1), DECK.y + postH / 2, yz); g.add(sk); }
    cabinDetails(g, cx, yz, yagW, yagL, DECK.y, postH, false);
    const floor = new THREE.Mesh(new THREE.BoxGeometry(yagW + 0.4, 0.25, yagL + 0.4), M.wood);
    floor.position.set(cx, YAG_Y - 0.125, yz); g.add(floor);
    // 自船の屋形は出入りできる部屋にする。間取りは推定で、入口の板間と畳の控えを分ける。
    // 外壁・柱・長押・竿縁天井と引き戸は共通の室内に任せ、窓の黒い板や楯を重ねない。
    const inside = addInterior(W, { name: '九鬼船の屋形', kind: 'shisha', profile: 'kizugawa', x: cx, z: yz,
      levels: [{ y: YAG_Y, w: yagW, d: yagL, h: 2.6 }],
      door: { side: -1, lx: 0, w: 1.8, h: 2.2 }, team: 0 });
    // 一重目の屋根（柱の上。四方へ葺き下ろす板屋根）
    const r1 = hipRoof(yagW + 1.6, yagL + 1.6, 1.3, M); r1.position.set(cx, YAG_Y + 2.6, yz); g.add(r1);
    // 二重目：望楼と黒い腰板。「高」は木の壁と切妻の板葺き屋根。
    // 復元像の上層は細い望楼ではなく、下層の大半を覆う長い屋形。
    // 本の大安宅船（cg/ataka1）：鉄板の総矢倉が同じ幅のまま三層に重なり、その上に切妻の望楼が載る。
    // 二・三層目は下と同じ幅の狭間の箱にし、望楼だけを細い板壁と切妻屋根で据える（見た目だけ。床・当たりは今まで通り）。
    const tier = new THREE.Mesh(plateBox(yagW + 0.3, 3.0, yagL + 0.3), M.tate);
    tier.position.set(cx, YAG_Y + 3.35 + 1.5, yz); g.add(tier);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(yagW + 0.5, 0.14, yagL + 0.5), M.wood);
    cap.position.set(cx, YAG_Y + 6.42, yz); g.add(cap);
    const bw = yagW * 0.55, bd = yagL * 0.45, by = YAG_Y + 6.5;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(bw, 1.7, bd), M.upperBoard); wall.position.set(cx, by + 0.85, yz); g.add(wall);
    cabinDetails(g, cx, yz, bw, bd, by, 1.7, true, false);
    const r2 = hipRoof(bw + 1.3, bd + 1.3, 1.4, M, true); r2.position.set(cx, by + 1.75, yz); g.add(r2);
    // 大筒から西を向くと視点は屋形側へ下がる。壁・柱・床・屋根を既存の遮り判定へ
    // 登録し、追従や揺れの後も壁の手前で止める。準備時だけ行い、舷や船体は含めない。
    // 屋形は壁の手前で視点を止め、板を透かさない。近距離の透かしを重ねると
    // 梁越しに奥の壁が浮き、床が四角く抜けて見える。材質は準備時だけ分けて使い回す。
    // 本の大安宅船（cg/ataka1・2）の総矢倉は、白い壁でなく鉄板を鋲で留めた黒い箱に狭間が並ぶ。
    // 戸口の面は出入りのため従来の壁のまま残し、左右と奥の三面だけ外から狭間の板で包む（見た目だけ。当たりは室内の壁）。
    for (const sd of [-1, 1]) {
      const side = new THREE.Mesh(plateBox(0.06, 2.6, yagL + 0.24), M.tate);
      side.position.set(cx + sd * (yagW / 2 + 0.12), YAG_Y + 1.3, yz); g.add(side);
    }
    const back = new THREE.Mesh(plateBox(yagW + 0.3, 2.6, 0.06), M.tate);
    back.position.set(cx, YAG_Y + 1.3, yz + yagL / 2 + 0.12); g.add(back);
    // 戸口の面も、戸（幅1.8m・高さ2.2m）の左右と上だけを包む。出入りの幅と高さは保つ。
    const frontZ = yz - yagL / 2 - 0.12, sideW = (yagW + 0.3 - 1.9) / 2;
    for (const sd of [-1, 1]) {
      const f = new THREE.Mesh(plateBox(sideW, 2.6, 0.06), M.tate);
      f.position.set(cx + sd * (0.95 + sideW / 2), YAG_Y + 1.3, frontZ); g.add(f);
    }
    const lintel = new THREE.Mesh(plateBox(1.9, 0.36, 0.06, 0.84, 0.98), M.tate);
    lintel.position.set(cx, YAG_Y + 2.42, frontZ); g.add(lintel);
    // 本の総矢倉は層の間に庇を出さず、鉄板の箱が二層目まで続く。一重目の板屋根を隠し、同じ板の帯で上の層へつなぐ。
    r1.visible = false;
    const band = new THREE.Mesh(plateBox(yagW + 0.3, 0.75, yagL + 0.3, 0.7, 0.98), M.tate);
    band.position.set(cx, YAG_Y + 2.6 + 0.37, yz); g.add(band);
    // 本の大安宅船（cg/ataka1）：黒い鉄板を明るい木の柱（一間おき）と段ごとの貫で押さえる格子。一つの InstancedMesh（見た目だけ）。
    // 戸口の両脇には通し柱を残し、下の貫を二つに分けて出入りの幅を保つ。床・当たりは変えない。
    {
      if (!ATK_FRAME) { ATK_FRAME = new THREE.MeshStandardMaterial({ map: shipTex().grain, bumpMap: shipTex().grain, bumpScale: 0.012, color: 0xc0a888, roughness: 0.86 }); shipHaze(ATK_FRAME); }
      const R = rigParts(), D = R.dummy, y0 = YAG_Y, y1 = YAG_Y + 6.4, hx = yagW / 2 + 0.2, hz = yagL / 2 + 0.2, parts = [];
      for (const sd of [-1, 1]) {
        const n = Math.max(2, Math.round(yagL / 1.15));
        for (let i = 0; i <= n; i++) parts.push([cx + sd * hx, (y0 + y1) / 2, yz - hz + 2 * hz * i / n, .16, y1 - y0, .16]);
      }
      for (const fz of [-1, 1]) {
        const n = Math.max(2, Math.round(yagW / 1.15));
        for (let i = 1; i < n; i++) {
          const x = cx - hx + 2 * hx * i / n;
          if (fz < 0 && Math.abs(x - cx) < 1.05) continue;
          parts.push([x, fz < 0 ? (y0 + 2.6 + y1) / 2 : (y0 + y1) / 2, yz + fz * hz, .16, fz < 0 ? y1 - y0 - 2.6 : y1 - y0, .16]);
        }
      }
      for (const sd of [-1, 1]) parts.push([cx + sd * 1.04, (y0 + y1) / 2, yz - hz, .18, y1 - y0, .18]);
      for (const y of [y0 + .08, y0 + 2.6, y0 + 3.35, y0 + 4.85, y1]) {
        for (const sd of [-1, 1]) parts.push([cx + sd * hx, y, yz, .2, .18, 2 * hz + .2]);
        parts.push([cx, y, yz + hz, 2 * hx + .2, .18, .2]);
        if (y > y0 + 2.5) parts.push([cx, y, yz - hz, 2 * hx + .2, .18, .2]);
        else for (const sd of [-1, 1]) parts.push([cx + sd * (hx + .95) / 2, y, yz - hz, hx - .95, .18, .2]);
      }
      const frame = new THREE.InstancedMesh(R.box, ATK_FRAME, parts.length);
      parts.forEach(([x, y, z, sx, sy, sz], i) => { D.position.set(x, y, z); D.rotation.set(0, 0, 0); D.scale.set(sx, sy, sz); D.updateMatrix(); frame.setMatrixAt(i, D.matrix); });
      frame.castShadow = true; frame.receiveShadow = true; g.add(frame);
    }
    const cabinMats = new Map();
    for (let i = cabinStart; i < g.children.length; i++) g.children[i].traverse((o) => {
      if (!o.isMesh) return;
      o.userData.camBlock = true;
      if (o.userData.shipPostFade) return;
      let mat = cabinMats.get(o.material);
      if (!mat) {
        mat = o.material.clone();
        mat.transparent = false; mat.depthWrite = true;
        mat.userData.camNearSolid = true;
        cabinMats.set(o.material, mat);
      }
      o.material = mat;
    });
    // 元の梯子位置を保つ。上端には戸口の踊り場を張り、出入りの札も同じ場所へ結ぶ。
    // 鉄板の箱を一枚の黒に見せない：外から柱と梁を浮かせ、床下の囲いには矢盾を立て並べる（見た目だけ。当たりは今まで通り）。
    {
      const R = rigParts(), D = R.dummy, frame = [], shields = [];
      const ox = yagW / 2 + 0.2, oz = yagL / 2 + 0.2, top = YAG_Y + 6.35;
      const put = (list, x, y, z, sx, sy, sz, rz = 0, rx = 0) => list.push([x, y, z, sx, sy, sz, rz, rx]);
      for (const y of [YAG_Y + 0.08, YAG_Y + 2.62, YAG_Y + 3.37, YAG_Y + 4.86]) {
        for (const sd of [-1, 1]) put(frame, cx + sd * ox, y, yz, 0.12, 0.16, yagL + 0.5);
        put(frame, cx, y, yz + oz, yagW + 0.5, 0.16, 0.12);
        if (y > YAG_Y + 2) put(frame, cx, y, yz - oz, yagW + 0.5, 0.16, 0.12);
      }
      const nz = Math.max(2, Math.round(yagL / 1.8)), nx = Math.max(2, Math.round(yagW / 1.8));
      for (let i = 0; i <= nz; i++) for (const sd of [-1, 1]) put(frame, cx + sd * ox, (YAG_Y + top) / 2, yz - oz + 2 * oz * i / nz, 0.15, top - YAG_Y, 0.15);
      for (let i = 1; i < nx; i++) put(frame, cx - ox + 2 * ox * i / nx, (YAG_Y + top) / 2, yz + oz, 0.15, top - YAG_Y, 0.15);
      // 戸口の面は柱を戸の両脇に立てる。出入りの幅は空けたまま。
      for (const sd of [-1, 1]) put(frame, cx + sd * 1.02, (YAG_Y + top) / 2, yz - oz, 0.15, top - YAG_Y, 0.15);
      // 床下の囲いの矢盾：板を束ねた楯を少し寝かせて並べ、横木を二本ずつ。
      const sx0 = yagW / 2 + 0.04, ns = Math.max(3, Math.floor(yagL / 1.25));
      for (const sd of [-1, 1]) for (let i = 0; i < ns; i++) {
        const z = yz - yagL / 2 + (i + 0.5) * yagL / ns, h = postH - 0.25, lean = sd * 0.09;
        put(shields, cx + sd * sx0, DECK.y + h / 2 + 0.05, z, 0.07, h, yagL / ns - 0.12, lean);
        for (const q of [0.28, 0.72]) put(frame, cx + sd * (sx0 + 0.05) + sd * (q - 0.5) * h * 0.09, DECK.y + 0.05 + h * q, z, 0.05, 0.08, yagL / ns - 0.2, lean);
      }
      for (const [list, mat] of [[frame, M.wood], [shields, M.board]]) {
        const mesh = new THREE.InstancedMesh(R.box, mat, list.length);
        for (let i = 0; i < list.length; i++) {
          const q = list[i]; D.position.set(q[0], q[1], q[2]); D.rotation.set(q[7], 0, q[6]); D.scale.set(q[3], q[4], q[5]); D.updateMatrix(); mesh.setMatrixAt(i, D.matrix);
        }
        mesh.castShadow = mesh.receiveShadow = true; g.add(mesh);
      }
    }
    const landingZ = yz - yagL / 2 - 0.3;
    const landing = new THREE.Mesh(rigParts().box, M.wood);
    landing.scale.set(2.1, 0.12, 0.6); landing.position.set(cx, YAG_Y - 0.06, landingZ);
    landing.userData.camBlock = true; g.add(landing);
    const deckId = addDeck({ x0: cx - 1.05, x1: cx + 1.05, z0: landingZ - 0.3, z1: landingZ + 0.3, y: YAG_Y, name: '屋形の踊り場' });
    const stair = new THREE.Mesh(rigParts().box, M.wood);
    stair.scale.set(1.4, 0.2, postH / Math.cos(0.9));
    stair.position.set(cx, DECK.y + postH / 2, yz - yagL / 2 - postH * 0.4); stair.rotation.x = -0.9;
    stair.userData.camBlock = true; g.add(stair);
    inside.ladderId = addLadder({ x: cx, z: yz - yagL / 2 - 0.6, y0: DECK.y, y1: YAG_Y, deck: deckId, name: '屋形の梯子' });
    const ladder = FL.ladders[inside.ladderId];
    ladder.topX = cx; ladder.topZ = landingZ;
    addShipFlags(g, cx, z1 - 0.7, DECK.y + TH, hw0 - 0.5, z0 - 2, high ? 5 : 2, true);
  } else {
    // 両脇の船：甲板の艫寄りに、板張りの低い屋形（見た目だけ。床は張らない）
    const yw = w * 0.4, yl = 6, yz = z1 - 6;
    const hut = new THREE.Mesh(new THREE.BoxGeometry(yw, 2.2, yl), M.board); hut.position.set(cx, DECK.y + 1.1, yz); g.add(hut);
    cabinDetails(g, cx, yz, yw, yl, DECK.y, 2.2);
    const r = hipRoof(yw + 1.2, yl + 1.2, 1.0, M); r.position.set(cx, DECK.y + 2.2, yz); g.add(r);
  }
  addBowGun(g, cx, z0 - 4.5, DECK.y + 1.25, -Math.PI / 2);
  for (const m of g.children) { m.castShadow = true; m.receiveShadow = true; }
  // 小さな編み目や縄まで影の描画を増やさない。
  if (high && castle) addDeckBulwark(g, cx, hw0);
  // 舷と船体を画面中央の透かしへ入れると、近い楯板が四角く消えて海が露出する。
  // 視点は船内へ収めるので板は残す。帆柱の遮り判定と布の透かしは従来どおり。
  // 12/05 クラウド 木津川口の持ち主（K564 の残り）：楯板一枚ごとの柱の束（十一）を、船一つの束へまとめる（形・材質・置き場は同じ）
  {
    const posts = []; g.traverse((o) => { if (o.isInstancedMesh && o.parent?.userData.tateWall) posts.push(o); });
    if (posts.length > 1) {
      const n = posts.reduce((a, o) => a + o.count, 0), one = new THREE.InstancedMesh(posts[0].geometry, posts[0].material, n), M4 = new THREE.Matrix4();
      let k = 0;
      for (const o of posts) { o.updateMatrix(); o.parent.updateMatrix(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M4); M4.premultiply(o.matrix).premultiply(o.parent.matrix); one.setMatrixAt(k++, M4); } o.removeFromParent(); }
      one.castShadow = posts[0].castShadow; one.receiveShadow = posts[0].receiveShadow; one.computeBoundingSphere(); g.add(one);
    }
    // 板・笠木・綱も一枚ごとに描いていた（十一枚×三）。材質ごとに一つの形へ
    const parts = new Map();
    for (const w of g.children.filter((c) => c.userData.tateWall && !c.isMesh)) {
      w.updateMatrix();
      for (const c of w.children) {
        if (!c.isMesh || c.isInstancedMesh) continue;
        const k = c.material.uuid + '|' + Object.keys(c.geometry.attributes).sort().join(',') + '|' + c.castShadow + c.receiveShadow;
        (parts.get(k) || parts.set(k, []).get(k)).push([w, c]);
      }
    }
    for (const list of parts.values()) {
      if (list.length < 2) continue;
      const geo = mergeGeometries(list.map(([w, c]) => { c.updateMatrix(); return (c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone()).applyMatrix4(c.matrix.clone().premultiply(w.matrix)); }));
      if (!geo) continue;
      const c0 = list[0][1], one = new THREE.Mesh(geo, c0.material); one.castShadow = c0.castShadow; one.receiveShadow = c0.receiveShadow;
      for (const [, c] of list) c.removeFromParent();
      g.add(one);
    }
    for (const w of g.children.filter((c) => c.userData.tateWall && !c.isMesh && !c.children.length)) g.remove(w);
  }
  // この船の不透明な材質だけを準備時に分け、同じ材質の部品で共有する。
  const hullMats = new Map();
  g.traverse((m) => {
    if (!m.isMesh) return;
    m.userData.camNear = true;
    const source = m.material;
    if (m.userData.camBlock || Array.isArray(source) || source.transparent || source.userData.camNearSolid) return;
    let mat = hullMats.get(source);
    if (!mat) {
      mat = source.clone(); mat.userData.camNearSolid = true;
      hullMats.set(source, mat);
    }
    m.material = mat;
  });
  return g;
}
// 船体・楯・屋根・大筒の動かない部品を材質ごとに結合し、同型の船で共有する。
const SHIP_PARTS = new Map();
function mergeShip(g, kind) {
  // 船体だけを共通の静止物の束へ写すと、動く乗員と旗から離れてしまう。
  // 船専用の結合と一括描画は残し、陸の景物の結合・固定からは船全体を外す。
  g.userData.noFreeze = true;
  // 12/05 クラウド 木津川口の持ち主（K564 の残り）：楯板の柱の束（InstancedMesh）は下の結合から外れ、楯板一枚ごとに入れ物と柱の束が残っていた（55）。先に一本ずつへ戻して結合に入れる
  flattenTate(g);
  const groups = new Map();
  g.updateMatrixWorld(true);
  g.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o === g.userData.sail || o === g.userData.flag ||
        o.material.transparent || o.material === rigParts().flagMat || o.userData.camBlock) return;
    const sig = Object.keys(o.geometry.attributes).sort().join(',');
    const key = o.material.uuid + '|' + o.castShadow + '|' + o.receiveShadow + '|' + sig;
    let list = groups.get(key);
    if (!list) { list = []; groups.set(key, list); }
    list.push(o);
  });
  for (const [key, list] of groups) {
    if (list.length < 2) continue;
    const cacheKey = kind + '|' + key;
    let geo = SHIP_PARTS.get(cacheKey);
    if (!geo) {
      const parts = list.map(o => {
        const part = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        part.clearGroups(); part.applyMatrix4(o.matrixWorld); return part;
      });
      geo = mergeGeometries(parts, false);
      for (const part of parts) part.dispose();
      if (!geo) continue;
      geo.computeBoundingSphere(); SHIP_PARTS.set(cacheKey, geo);
    }
    const first = list[0], mesh = new THREE.Mesh(geo, first.material);
    mesh.castShadow = first.castShadow; mesh.receiveShadow = first.receiveShadow;
    for (const o of list) o.removeFromParent();
    g.add(mesh);
  }
  return shipSeaHaze(g);
}
// 大安宅船の総矢倉（reports/ref/cg/ataka1・ataka2）：舷の上に二段の箱を立て、黒い鉄板（鋲・三角と四角の狭間）を
// 明るい木の柱と貫の格子で押さえる。上は板張りの戦う床と楯板、艫寄りに二重の天守（板壁・板葺き）。
// 形は全艘で共有し、材質ごとに一つへまとめる（mergeShip）。舳先の大筒の台は箱の外に残す
let ATK_SKIRT = null;
const ATK_TOP = 6.1, ATK_BOX = { x: 5.3, z0: -12.6, z1: 9.6, y0: 2.5, tiers: [2.5, 4.3, 6.1] };
let ATK_FRAME = null;
function ironBox(g, M) {
  const B = ATK_BOX, R = rigParts();
  if (!ATK_FRAME) { ATK_FRAME = new THREE.MeshStandardMaterial({ map: shipTex().grain, bumpMap: shipTex().grain, bumpScale: 0.012, color: 0xc0a888, roughness: 0.86 }); shipHaze(ATK_FRAME); }
  const panel = (ax, az, bx, bz, y0, h) => {
    const L = Math.hypot(bx - ax, bz - az), geo = new THREE.PlaneGeometry(L, h), uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * L / 4);
    const m = new THREE.Mesh(geo, M.tate);
    m.position.set((ax + bx) / 2, y0 + h / 2, (az + bz) / 2); m.rotation.y = Math.atan2(bx - ax, bz - az) - Math.PI / 2; g.add(m);
  };
  const sides = [[-B.x, B.z0, -B.x, B.z1], [B.x, B.z1, B.x, B.z0], [-B.x, B.z1, B.x, B.z1], [B.x, B.z0, -B.x, B.z0]];
  for (let t = 0; t < B.tiers.length - 1; t++) for (const [ax, az, bx, bz] of sides) panel(ax, az, bx, bz, B.tiers[t], B.tiers[t + 1] - B.tiers[t]);
  // 柱（2.2m おき）と貫（段の境）。明るい木で鉄板を押さえる
  const posts = [], H = ATK_TOP - B.y0 + 0.2;
  for (const [ax, az, bx, bz] of sides) {
    const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 2.2);
    for (let i = 0; i < n; i++) posts.push([ax + (bx - ax) * i / n, az + (bz - az) * i / n]);
  }
  const post = new THREE.InstancedMesh(R.box, ATK_FRAME, posts.length), D = R.dummy;
  posts.forEach(([x, z], i) => {
    const out = Math.abs(Math.abs(x) - B.x) < 0.01 ? Math.sign(x) * 0.08 : 0, outZ = out ? 0 : Math.sign(z) * 0.08;
    D.position.set(x + out, B.y0 + H / 2 - 0.1, z + outZ); D.rotation.set(0, 0, 0); D.scale.set(0.24, H, 0.24); D.updateMatrix(); post.setMatrixAt(i, D.matrix);
  });
  g.add(post);
  for (const y of B.tiers) {
    for (const sd of [-1, 1]) {
      const a = new THREE.Mesh(R.box, ATK_FRAME); a.scale.set(0.26, 0.24, B.z1 - B.z0 + 0.3); a.position.set(sd * (B.x + 0.1), y, (B.z0 + B.z1) / 2); g.add(a);
      const b = new THREE.Mesh(R.box, ATK_FRAME); b.scale.set(2 * B.x + 0.3, 0.24, 0.26); b.position.set(0, y, sd > 0 ? B.z1 + 0.1 : B.z0 - 0.1); g.add(b);
    }
  }
  // 11/1 採点「箱の壁」：一段目と二段目の境に、瓦の腰庇を四方へ一メートル張り出す（手本 02・04 の安宅船の重なる屋根）。
  //   切り立った箱の面を庇の影で二段に割る。形は一つを全艘で使い回し、mergeShip で材質ごとにまとめる。
  if (!ATK_SKIRT) {
    const sw = 2 * B.x + 2, sd = B.z1 - B.z0 + 2, geo = new THREE.BoxGeometry(sw, 0.55, sd), p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > 0) { p.setX(i, Math.sign(p.getX(i)) * (B.x - 0.05)); p.setZ(i, Math.sign(p.getZ(i)) * ((B.z1 - B.z0) / 2 - 0.05)); }
      uv.setXY(i, (p.getX(i) + p.getZ(i)) / 6.4, p.getY(i) + 0.5);
    }
    geo.computeVertexNormals(); ATK_SKIRT = geo;
  }
  const skirt = new THREE.Mesh(ATK_SKIRT, M.tile); skirt.position.set(0, B.tiers[1] + 0.05, (B.z0 + B.z1) / 2); g.add(skirt);
  // 上の床と楯板
  const top = new THREE.Mesh(R.box, M.deck); top.scale.set(2 * B.x - 0.1, 0.16, B.z1 - B.z0 - 0.1); top.position.set(0, ATK_TOP, (B.z0 + B.z1) / 2); g.add(top);
  for (const [ax, az, bx, bz] of sides) g.add(tateWall(ax * 0.99, az, bx * 0.99, bz, ATK_TOP, 1.1, M));
  // 二重の天守（艫寄り）。下重は板壁に武者窓、腰の庇。上重は切妻
  const tz = -7.6;
  const w1 = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.3, 5.4), M.upperBoard); w1.position.set(0, ATK_TOP + 1.15, tz); g.add(w1);
  cabinDetails(g, 0, tz, 6.2, 5.4, ATK_TOP, 2.3, true, false);
  const r1 = hipRoof(7.6, 6.8, 0.9, M); r1.position.set(0, ATK_TOP + 2.3, tz); g.add(r1);
  const w2 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.9, 3.8), M.upperBoard); w2.position.set(0, ATK_TOP + 3.0 + 0.95, tz); g.add(w2);
  cabinDetails(g, 0, tz, 4.4, 3.8, ATK_TOP + 3.0, 1.9, true, false);
  const r2 = hipRoof(5.8, 5.2, 1.6, M, true); r2.position.set(0, ATK_TOP + 4.9, tz); g.add(r2);
}
// 12/25 kaito「船は調べて Blender で作ればいい」（?fune3d=1）：Blender の船の形の材質。色は形の頂点の色、木目は今の船の絵。
let FUNEMAT = null;
function funeMat() {
  if (!FUNEMAT) { FUNEMAT = new THREE.MeshStandardMaterial({ map: shipTex().grain, vertexColors: true, roughness: 0.86, side: THREE.DoubleSide }); FUNEMAT.color.setScalar(1.45);   /* 木目の絵を掛けると暗く沈むので、今の船の板の明るさへ揃える */ shipHaze(FUNEMAT); }
  return FUNEMAT;
}
// 遠い五艘の供船。乗員は共有する軽い形で表す。舳先は +z
let ATK = null;
// 滝川一益の白船（信長公記：九鬼の大船六艘に、滝川の白舟一艘が添う）。鉄張りでない白木の大船として、九鬼の黒い船と分ける。
let WHITESHIP = null;
function whiteShipMats() {
  if (WHITESHIP) return WHITESHIP;
  // 白木（塗らない檜）の明るい板。胴・楯板・屋形の板を木目の地に明るい色で揃える。
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const g = c.getContext('2d'); g.fillStyle = '#cbbb9a'; g.fillRect(0, 0, 128, 256);
  for (let x = 0; x < 128; x += 2) {
    const v = Math.sin(x * 0.37) * 9 + Math.sin(x * 1.9) * 5 + ((x * 53) % 11) - 5;
    g.fillStyle = `rgba(${v > 0 ? '236,226,204' : '120,100,74'},${Math.min(0.28, Math.abs(v) / 44)})`; g.fillRect(x, 0, 2, 256);
  }
  // 板の継ぎ目と、潮で灰に寄った下の方
  g.fillStyle = 'rgba(70,58,44,0.45)'; for (let y = 0; y < 256; y += 32) g.fillRect(0, y, 128, 1.5);
  const sea = g.createLinearGradient(0, 0, 0, 256); sea.addColorStop(0, 'rgba(60,56,50,0)'); sea.addColorStop(0.75, 'rgba(60,56,50,0.05)'); sea.addColorStop(1, 'rgba(50,48,44,0.35)');
  g.fillStyle = sea; g.fillRect(0, 0, 128, 256);
  const grain = new THREE.CanvasTexture(c); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.colorSpace = THREE.SRGBColorSpace;
  const light = (color) => new THREE.MeshStandardMaterial({ map: grain, color, roughness: 0.9, side: THREE.DoubleSide });
  WHITESHIP = { ...shipMats(), board: light(0xffffff), hull: light(0xf2ece0), tate: light(0xfaf4ea),
    plaster: new THREE.MeshStandardMaterial({ color: 0xe4ddd0, roughness: 0.95 }) };
  for (const k of ['board', 'hull', 'tate', 'plaster']) shipHaze(WHITESHIP[k]);
  return WHITESHIP;
}
function atakeLite(W, white = false) {
  const high = !white, M = white ? whiteShipMats() : ironShipMats();
  if (!ATK) {
    const L = 26, hw = 5.5; // 舳先を含め長さ32m・幅11m（別本の寸法を採る）
    ATK = {
      body: loftHull(-L / 2, L / 2 + 6, (z) => hw * (z > L / 2 - 4 ? 0.18 + 0.82 * Math.sqrt(Math.max(0, (L / 2 + 6 - z) / 10)) : 1), (z) => 2.6 + (z > L / 2 - 4 ? 1.1 * ((z - (L / 2 - 4)) / 10) ** 2 : 0), -2, 14),
      tateL: L, hw,
      yag: new THREE.BoxGeometry(5.6, 2.4, 8), bow: null,
    };
  }
  const g = new THREE.Group();
  if (high && !ATK.ironBody) {
    ATK.ironBody = loftHull(-13, 19, z => 5.5 * (z > 10 ? 0.55 + 0.45 * Math.sqrt(Math.max(0, (19 - z) / 9)) : 1), () => 2.6, -2, 14, true);
    ATK.ironBody = ironHullUV(ATK.ironBody, () => 2.6, -2);
  }
  const F3 = high ? fune3dGeo('atake') : null;   // 12/25 Blender の鉄甲の大安宅船（船体・総矢倉・屋形を一つの形で）
  if (F3) g.add(new THREE.Mesh(F3, funeMat())); else g.add(new THREE.Mesh(high ? ATK.ironBody : ATK.body, high ? M.hull : M.board));
  const deck = new THREE.Mesh(rigParts().box, M.wood); deck.scale.set(10.5, 0.18, 24); deck.position.set(0, 2.5, -1); if (!F3) g.add(deck);
  if (high && !F3) ironBox(g, M);
  else {
    for (const sd of [-1, 1]) g.add(tateWall(sd * (ATK.hw - 0.05), -ATK.tateL / 2, sd * (ATK.hw - 0.05), ATK.tateL / 2 - 3, 2.5, 1.2, M));
    const y1 = new THREE.Mesh(ATK.yag, M.board); y1.position.set(0, 3.8, -4); g.add(y1);
    const r1 = hipRoof(7, 9.6, 1.4, M); r1.position.set(0, 5.0, -4); g.add(r1);
    const tw = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.6, 3.2), M.plaster); tw.position.set(0, 6.6, -4); g.add(tw);
    const r2 = hipRoof(3.8, 4.2, 1.0, M); r2.position.set(0, 7.4, -4); g.add(r2);
  }
  addShipFlags(g, 0, -12, high ? ATK_TOP + 1.1 : 3.7, ATK.hw - 0.5, 16, high ? 5 : 1);
  addOars(g, 0, ATK.hw, high ? -10 : -9, 10, high ? 22 : 10, high ? 7 : 5.5, true, true, high ? 1.55 : 0.45, high ? -1 : 0);
  if (!F3) { addShipBeams(g, 0, ATK.hw, -11, 9, 1.4); addHullRibs(g, 0, ATK.hw, -11, 9, 2.6, -2); }
  addSail(g, 5, 7, 5, 7.2, true); addWake(g, ATK.hw, 30);
  for (const sd of [-1, 1]) {
    if (!F3) g.add(tateWall(sd * (high ? 3.0 : 0), 19, sd * ATK.hw, 10, 2.5, 1.2, M));
  }
  if (high) {
    if (!F3) bowGunWall(g, 0, 19, 3, 2.5, 1.2, M);
    // 舷の折れに沿う台形の床。元の矩形床との隙間と、両脇の海が見える穴を塞ぐ。
    if (!ATK.foredeck) {
      const floor = new THREE.BufferGeometry();
      floor.setAttribute('position', new THREE.Float32BufferAttribute([
        -5.45, 2.59, 10, 5.45, 2.59, 10, 3, 2.59, 19, -3, 2.59, 19,
      ], 3));
      floor.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.78, 1, 0.22, 1], 2));
      floor.setIndex([0, 2, 1, 0, 3, 2]); floor.computeVertexNormals(); ATK.foredeck = floor;
    }
    if (!F3) g.add(new THREE.Mesh(ATK.foredeck, M.deck));
    addBowGun(g, 0, 18.2, 3.75, Math.PI / 2);
  }
  // 自船と同じ三門を、西の舷へ。遠景でも筒を小さくせず、共有する形を使う。
  for (const z of [-8, 0, 8]) {
    const gun = taihou(M); compactShip(gun); gun.position.set(-5.4, 3.4, z); g.add(gun);
  }
  for (const m of g.children) m.castShadow = m.material !== RIG?.foamMat;
  return mergeShip(g, F3 ? 'atakeF3' : high ? 'atakeIron2' : 'atakeWhite');
}
// 小早（毛利の小舟）：細い胴、舷に竹の楯（たてかけた板）、櫂。舳先は +z
// 小早の形と材質は一つを使い回す（出すたびに作ると、戦の途中で作り直しが起きて重い）
let KOB = null;
function kobaya() {
  const M = shipMats();
  if (!KOB) {
    KOB = {
      body: loftHull(-5, 5.6, (z) => 1.35 * (z > 2 ? 0.15 + 0.85 * Math.sqrt(Math.max(0, (5.6 - z) / 3.6)) : z < -4 ? 0.8 : 1), (z) => 0.75 + (z > 2.5 ? 0.6 * ((z - 2.5) / 3.1) ** 2 : 0), -0.5, 10),
      shield: new THREE.BoxGeometry(0.08, 0.9, 1.1),
      mast: new THREE.CylinderGeometry(0.04, 0.05, 3.2, 4),
      flag: rigParts().flagGeo ||= shipFlagGeometry(0.6, 1.6),
    };
  }
  const g = new THREE.Group();
  const F3 = fune3dGeo('kobaya');   // 12/25 Blender の小早（半垣造り・水押）
  if (F3) g.add(new THREE.Mesh(F3, funeMat())); else {
  g.add(new THREE.Mesh(KOB.body, M.board));
  for (const sd of [-1, 1]) for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(KOB.shield, M.wood); s.position.set(sd * 1.25, 1.15, -3.6 + i * 1.15); s.rotation.z = sd * -0.12; g.add(s); }
  // 11/2 楯板の上の桟・舳先の水押・艫の櫓（村上水軍博物館の小早の復元船・『肥前名護屋城図屏風』）。箱の舟に見せない。
  const box = rigParts().box;
  const part = (mat, x, y, z, sx, sy, sz, rx = 0, rz = 0) => { const m = new THREE.Mesh(box, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); g.add(m); };
  for (const sd of [-1, 1]) part(M.dark, sd * 1.31, 1.62, -0.75, 0.1, 0.08, 7.0, 0, sd * -0.12);
  part(M.dark, 0, 1.55, 5.75, 0.14, 1.3, 0.2, 0.45);
  part(M.wood, 0.5, 0.75, -6.4, 0.08, 0.08, 3.2, -0.5);
  part(M.dark, 0.5, -0.05, -7.7, 0.22, 0.03, 1.0, -0.5);
  const deck = new THREE.Mesh(rigParts().box, M.wood); deck.scale.set(2.4, 0.12, 8.2); deck.position.set(0, 0.65, -0.6); g.add(deck);
  }
  addOars(g, 0, 1.25, -2.8, 2, 4, 3.2); addWake(g, 1.35, 10);
  const mast = new THREE.Mesh(KOB.mast, M.dark); mast.position.set(0, 2.3, -3.8); g.add(mast);
  const R = rigParts();
  if (!R.flagMat) R.flagMat = new THREE.MeshStandardMaterial({ map: flagTexture('mori'), side: THREE.DoubleSide, roughness: 0.9 });
  const fl = new THREE.Mesh(KOB.flag, R.flagMat); g.userData.flag = fl; fl.position.set(0, 2.9, -3.8); fl.rotation.y = Math.PI / 2; g.add(fl);
  for (const m of g.children) m.castShadow = m.material !== RIG?.foamMat;
  return mergeShip(g, F3 ? 'kobayaF3' : 'kobaya');
}
let CREW = null;
function addCrew(g, y, count, wide = false) {
  if (!CREW) CREW = { body: new THREE.CylinderGeometry(0.22, 0.25, 1.15, 5), mat: new THREE.MeshStandardMaterial({ color: 0x393831, roughness: 1 }) };
  // 供船の乗員だけは、頭・胴・曲げた手足を一つの形へ束ねる。遠い船団は元の軽い形。
  if (!CREW.ready) {
    const parts = [], color = new THREE.Color();
    const piece = (geo, x, y, z, rx, shade) => {
      geo.rotateX(rx); geo.translate(x, y, z); color.setHex(shade);
      const colors = new Float32Array(geo.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3) { colors[i] = color.r; colors[i + 1] = color.g; colors[i + 2] = color.b; }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3)); parts.push(geo);
    };
    piece(new THREE.BoxGeometry(.42, .48, .25), 0, 1.08, 0, .12, 0x4d544f);
    piece(new THREE.CylinderGeometry(.23, .27, .3, 6), 0, .73, 0, 0, 0x5a5e5a);
    piece(new THREE.SphereGeometry(.115, 6, 4), 0, 1.47, .015, 0, 0x9a8061);
    piece(new THREE.ConeGeometry(.25, .13, 8), 0, 1.6, 0, 0, 0x3a4040);
    for (const side of [-1, 1]) {
      piece(new THREE.BoxGeometry(.14, .35, .15), side * .13, .49, side * .09, side * .3, 0x5e6660);
      piece(new THREE.BoxGeometry(.1, .32, .12), side * .13, .17, side * .1, -side * .22, 0x4b514c);
      piece(new THREE.BoxGeometry(.13, .32, .13), side * .28, 1.06, .08, -.55, 0x5e6660);
      piece(new THREE.BoxGeometry(.1, .28, .1), side * .27, .93, .26, -1.15, 0x50574f);
    }
    piece(new THREE.CylinderGeometry(.018, .018, 2.2, 4), .27, 1.25, .38, -.55, 0x82765a);
    CREW.ready = mergeGeometries(parts, false); for (const part of parts) part.dispose();
    CREW.readyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 });
  }
  const mesh = new THREE.InstancedMesh(CREW.ready, CREW.readyMat, count), D = rigParts().dummy;
  for (let i = 0; i < count; i++) {
    D.position.set((i % 2 ? 1 : -1) * (wide ? 3.5 : 0.6), y, -3.4 + Math.floor(i / 2) * (wide ? .9 : 1.1));
    D.rotation.set(0, (i % 2 ? 1 : -1) * Math.PI / 2 + Math.sin(i * 2.4) * .18, 0); D.scale.set(1, 1, 1); D.updateMatrix(); mesh.setMatrixAt(i, D.matrix);
  }
  g.add(mesh); g.userData.crew = mesh; shipSeaHaze(mesh);
}
// 11/21 クラウド k365-03（K564 iPhone 高・木津川口 1コマ 39.5ms・三角 105万）：沖の舟の乗員は一人 208 面（頭・胴・手足・槍）。
//   六十m より先では数画素なので、同じ色の箱二つ（胴と頭・24 面）の形に替える。近くの舟の見た目は変えない（並び・数・色は同じ）
function crewFarGeo() {
  if (CREW.far) return CREW.far;
  const parts = [], color = new THREE.Color();
  const piece = (geo, y, shade) => {
    geo.translate(0, y, 0); color.setHex(shade);
    const c = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < c.length; i += 3) { c[i] = color.r; c[i + 1] = color.g; c[i + 2] = color.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); parts.push(geo.index ? geo.toNonIndexed() : geo);
  };
  if (T12CREW) {   // 12/29 T12：箱二つでは iPhone の細かさで槍の無い箱に見えるので、近い形と同じ色・置き場の 胴・草摺・脚・頭・笠・槍 の 72 面にする（近い形 208 面）
    const at = (geo, x, y, z, rx, shade) => { geo.rotateX(rx); geo.translate(x, 0, z); piece(geo, y, shade); };
    at(new THREE.BoxGeometry(.6, .46, .27), 0, 1.08, .03, .1, 0x525953);
    at(new THREE.CylinderGeometry(.23, .29, .32, 4, 1, true), 0, .73, 0, 0, 0x5a5e5a);
    for (const side of [-1, 1]) at(new THREE.BoxGeometry(.13, .62, .14), side * .13, .31, side * .06, side * .1, 0x555c56);
    at(new THREE.BoxGeometry(.19, .2, .19), 0, 1.46, .015, 0, 0x9a8061);
    at(new THREE.ConeGeometry(.26, .15, 5, 1, true), 0, 1.61, 0, 0, 0x3a4040);
    at(new THREE.CylinderGeometry(.02, .02, 2.2, 3, 1, true), .27, 1.25, .38, -.55, 0x82765a);
  } else {
  piece(new THREE.BoxGeometry(.44, 1.25, .28), .63, 0x4d544f);
  piece(new THREE.BoxGeometry(.26, .3, .26), 1.48, 0x6a5e4a);
  }
  const want = Object.keys(CREW.ready.attributes);
  for (const p of parts) for (const k of Object.keys(p.attributes)) if (!want.includes(k)) p.deleteAttribute(k);
  CREW.far = mergeGeometries(parts, false) || CREW.ready;
  return CREW.far;
}
// 12/29 T12（重さ）：束ね（batchFleet）が組んだ時の形を固定で描いていたので、この替えは束に入った舟では効かず、真ん中 102m の約 490 人が 208 面のまま一コマ 10 万面を占めていた。
//   束を近い形・遠い形の二つに分け、兵ごとに今の形の束へ入れる（人数・置き場は同じ）。箱の形が粗く見えないよう替える線は 60→100m。?t12crew=0 で前
const T12CREW = typeof location === 'undefined' || !/[?&]t12crew=0(&|$)/.test(location.search);
const CREW_FAR_D = T12CREW ? 100 : 60;
function crewLod(g, cam, fog, t) {
  const m = g.userData.crew; if (!m || !cam || !CREW?.ready || m.geometry !== CREW.ready && m.geometry !== CREW.far) return;
  const far = Math.hypot(g.position.x - cam.position.x, g.position.z - cam.position.z) > CREW_FAR_D && Math.hypot(g.position.x - uttaSpot.x, g.position.z - uttaSpot.z) > 16;   // K1889：撃った先を寄せて見せる舟は近い形
  const want = far ? crewFarGeo() : CREW.ready;
  if (m.geometry === want) return;
  // 12/25 クラウドせ（一番の禁止「映っている兵の遠い形への差し替え」）：近い形→箱の形は、舟が画面の外か霧の奥の時だけ（遠い形→近い形はいつでも）
  const first = !(t > 1);   // 戦の始まる前の組み立て（まだ一コマも映っていない）は差し替えてよい
  if (K1225CREW && !first && want !== CREW.ready && crewSeen(g, cam, fog)) return;
  m.geometry = want;
}
const K1225CREW = !/[?&]k1225crew=0(&|$)/.test(globalThis.location?.search || '');
const _crewFr = new THREE.Frustum(), _crewPm = new THREE.Matrix4(), _crewSp = new THREE.Sphere();
function crewSeen(g, cam, fog) {
  const d = Math.hypot(g.position.x - cam.position.x, g.position.z - cam.position.z);
  if (fog && fog.far && d > fog.far * 0.9) return false;
  if (fog && fog.density && 1 - Math.exp(-((fog.density * d) ** 2)) > 0.9) return false;
  cam.updateMatrixWorld(); _crewPm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _crewFr.setFromProjectionMatrix(_crewPm);
  g.getWorldPosition(_crewSp.center); _crewSp.radius = 30;   // 半秒ごとの見直しの間にカメラが回っても映らぬよう広めに
  return _crewFr.intersectsSphere(_crewSp);
}

const boardingAxis = new THREE.Vector3(0, 0, 1), boardingDirection = new THREE.Vector3();
// 近い舟の乗員は準備時か出撃時に本物へ替える。同じ兵が舟と甲板を往復する。
let crewLeadN = 0;   // kaito 11/1 の紙：毛利水軍の将と村上水軍の将を交互に（各手の将の名は史料に無い）
function shipCrew(rt, b, team, count, wide = false, ranged = false) {
  const make = team ? enemyGroup : allyGroup;
  // 11/18 19:55 クラウド持ち主（描かずの数え：十五分で甲板に倒れた乗り手の侍は3人だけ＝乗り込む舟の多くは鉄砲・弓の舟で、斬り込みの侍が乗っていなかった）：毛利の鉄砲・弓の舟も、槍の乗り手の四人に一人を侍に（描く数は同じ）
  const list = ranged ? [...(b.big ? [{ type: 'samurai', n: 1, o: { name: crewLeadN++ % 2 ? '村上元吉' : '乃美宗勝', horse: false, hat: 'kabuto_m', flagScale: 1.8 } }] : []), { type: 'gun', n: count / 4 - (b.big ? 1 : 0) }, { type: 'bow', n: count / 4 }, ...(team && count >= 8 ? [{ type: 'samurai', n: Math.round(count / 8) }] : []), { type: 'ashigaru', n: count / 2 - (team && count >= 8 ? Math.round(count / 8) : 0), o: { spear: 'su' } }]
    // 11/18 bot「簡単すぎる・十五分で刃の傷0」：毛利の乗り手が足軽だけで、本人の近い一突き（closeHit）で一人ずつ倒れて斬り返す前に終わった。
    // 村上水軍の切り込みは侍が先に立つ（docs/journey/kizugawa.md）。乗り手四人に一人を侍にし、受けて斬り返す相手を混ぜる（描く数は同じ）
    : team && count >= 4 ? [{ type: 'samurai', n: Math.max(1, Math.round(count / 4)) }, { type: 'ashigaru', n: count - Math.max(1, Math.round(count / 4)), o: { spear: 'su' } }]
    : [{ type: 'ashigaru', n: count, o: { spear: 'su' } }];
  const g = make(rt, { name: team ? '舟の毛利勢' : '供船の兵', faction: team ? 'mori' : 'oda', fixed: true,
    fullStrength: true, noGuard: true, anchor: { x: b.x, z: b.z }, order: 'hold', width: 2, spacing: 0.8,
    seekRange: 90, aggro: 14, morale: 80, ...(K1226TF && team && rt.t > 3 ? { capKeep: count } : null) }, dress(list, team ? MORI : ODA));
  b.group = g; g.boat = b;
  if (b.exit) {
    // 乗り口の板は一艘に一本。舟から甲板までの足場を、兵と同じ座標で描く。
    b.boardLocal = { x: 0, z: 3.2 }; b.boardPoint = new THREE.Vector3();
    b.boardPlank = new THREE.Mesh(rigParts().box, shipMats().wood);
    b.boardPlank.visible = false; b.boardPlank.receiveShadow = true;
    rt.scene.add(b.boardPlank);
  }
  for (let i = 0; i < g.units.length; i++) {
    const u = g.units[i]; u.shipBoat = b;
    // 舟には矢玉の備えがある。陸の携行分（二十発・二十四本）だけでは、
    // 十五分の戦の途中で撃ち尽くし、舟の上で刀を抜いたまま立ち尽くす。
    // 九秒に一発でも十八分ぶん。補充は出撃時だけにし、毎コマ戻さない。
    if (u.type === 'gun') u.gunAmmo = 120;
    else if (u.type === 'bow') u.arrowAmmo = 120;
    // 11/18 19:40 クラウド持ち主（描かずの数え：③で乗り手の侍は本人の二・五m 内まで来て五度振りかぶったが、本人の軽い突きで五度とも振りが止まり、十五分で刃の傷0）：
    //   毛利の乗り手の侍は、本人の軽い突きでは振りを止めない（根白坂・八王子と同じ共通の u.poiseVsP。数と強さは同じ）
    if (team && u.type === 'samurai') u.poiseVsP = true;
    u.shipLocal = { x: (i % 2 ? 1 : -1) * (wide ? 3 : 0.55), z: -3 + Math.floor(i / 2) * 1.25 };
    u.shipPost = { x: b.x, y: b.deckY, z: b.z }; u.shipHold = u.shipPost; u.perch = u.shipPost;
    // 12/09 F08（1.11「遠くの角ばった兵」）：舟の上の兵も VAT で描く（長島の舟と同じ perchVat）。霧の手前30〜80mで部品の体（角ばった体）が84体見えていた
    // 12/12 司令塔：櫓の守りと同じ物差しに（司令塔の判断で既定は入り）。?f08perch=0＝切／既定（=1）＝骨の人で描かれていない時だけ束（soft）／?f08perch=2＝12/09 の形
    u.perchVat = F08_PERCH;
    // 乗り移る時も同じ入れ物を使う。毎コマの生成をしない。
    u.shipTransit = { active: false, start: 0, returning: false, x: 0, y: 0, z: 0, heading: 0, stepped: false };
  }
  // 11/18 クラウド 木津川口（⑥写真の目）：本物の兵が舟に乗ると置きの乗員を全部消していた→乗り手が甲板へ渡った後の小早で、櫂だけが独りで漕いでいた。
  //   戦わない漕ぎ手（水主）を櫂の付け根に低く座らせて残す（同じ束の数を減らして並べ直すだけ。描く数は増えない）。
  const cr = b.m.userData.crew, row = b.m.userData.rowing;
  if (cr && row?.rows?.length) {
    const D = rigParts().dummy, y = cr.instanceMatrix.array[13] - 0.42, n = Math.min(cr.count, row.rows.length);
    for (let k = 0; k < n; k++) {
      const o = row.rows[Math.floor(k * row.rows.length / n)];
      D.position.set(row.cx + o.sd * Math.max(0.6, row.hw - 0.32), y, o.z);
      D.rotation.set(0.25, o.sd * 0.25, 0); D.scale.set(1, 0.82, 1); D.updateMatrix(); cr.setMatrixAt(k, D.matrix);
    }
    cr.count = n; cr.instanceMatrix.needsUpdate = true;
  } else if (cr) cr.visible = false;
  syncShipCrew(rt, b);
  return g;
}
// 11/21 10:20 クラウド定時の持ち主（K564 重さの本丸）：沖の船団（kzMass・本人から百十〜二百五十m・乗り込みに出ない毛利の槍の乗り手 千二百〜千五百人）が
//   兵の並び（army.units）に入ったまま、毎コマ全員をたどる所（units.js update・prepareQuality・rebuildGrid・思案・手足）を回っていた。
//   設楽原の柵（b_shitaragahara.js shIdle の parked）と同じ形で、本人から百m より遠い沖の船団の乗り手は army.parked へ移す（体は場に残し、syncShipCrew が舟と一緒に運ぶ）。
//   画面の両軍の人数は変えない（休む数を army._shedN に足す＝hud_army.js countedForce が「討たれていない」として数える）。
//   舟が百m 内へ寄る・傷を受ける・崩れて退く時は 0.5 秒で戻す。既定で外す（?kzpark=0 で止める・下の訳）
const K1225KZK = !/[?&]k1225kzk=0(&|$)/.test(globalThis.location?.search || '');
const K1216KZP = typeof location === 'undefined' || !/[?&]k1216kzp=0(&|$)/.test(location.search);
function kzParkTick(rt) {
  const F = rt.flags, A = rt.army, P = rt.player?.u?.pos;
  if (!P || !F.seaShips || (F._kzParkT || 0) > rt.t) return;
  F._kzParkT = rt.t + 0.5;
  // 10:55：act bot 二回とも「兵が一息で飛んだ（舟の毛利勢・8m）」が四百〜五百八十回出た。
  //   11:55 クラウド定時の持ち主：外さない回（基準）でも0秒に同じ六百回が出た＝外す所為ではなく、遠い舟の乗り手の初めの置き場（syncShipCrew の三コマに一度）が元。そこを直し、既定で外す（?kzpark=0 で止める）
  if (typeof location !== 'undefined' && /[?&]kzpark=0\b/.test(location.search)) return;
  const park = A.parked || (A.parked = []), shed = A._shedN || (A._shedN = {});
  // 12/16 16 UTC クラウドわ（重さ・iPhone 見なし）：外し始めを三秒待つ間、遠い舟の乗り手 400 余りも毎コマ回り、開戦の三秒の一コマが中央 17〜23ms・跳ね 81〜85ms だった。
  //   舟の置き（syncShipCrew の初めの数コマ）が済む 0.5 秒から外す（?k1216kzp=0 で前の三秒）
  const stop = rt.over || F.ending || rt.t < (K1216KZP ? 0.5 : 3);
  const C = rt.camera?.position;
  // 11/21 22:40 クラウド 木津川口の持ち主（K564）：携帯の見なしで300秒の生きた兵 475 人のうち 409 人が沖の味方の供船（F.escorts・本人から九十〜二百七十m）の乗り手で、
  //   毎コマ共通の思案・手足を回していた。供船も同じに外す。ただし撃ち合いを止めないよう、舟から九十五m 内に休んでいない毛利の兵がいる間は外さない。
  let foes = null;
  for (const b of F.seaShips) {
    if (!(b.kzMass || b.kzEscort) || !b.group) continue;
    // 外すのは百十m より先・戻すのは百m の内（境目で舟が揺れて外し戻しを繰り返さない）
    const d2 = (b.m.position.x - P.x) ** 2 + (b.m.position.z - P.z) ** 2;
    let far = !stop && b.alive && !b.damageStage && !b.group.routed && d2 > (b._kzParked ? 10000 : 12100);
    // 12/25 14:40 クラウド 木津川口の持ち主（K1225KZK・全アカウントの一番の禁止「映っている兵が近づくと消える」）：近づく試し（kieru_walk・描く形）で、
    //   視点が本人から離れた（台本のカメラ・二百三十m）間、視点の六十八〜八十m の供船の兵が休みへ移る時に描かれなくなった（消え 12・休んだ兵は近い体を描かない）。
    //   本人だけでなく視点からも百十m より先（戻しは百m 内）の時だけ外す。人数・強さ・遠い時の軽さは同じ。?k1225kzk=0 で前
    if (far && K1225KZK && C) far = (b.m.position.x - C.x) ** 2 + (b.m.position.z - C.z) ** 2 > (b._kzParked ? 10000 : 12100);
    if (far && b.kzEscort) {
      if (!foes) { foes = []; for (const u of A.units) if (u.team === 1 && u.alive && !u.dying) foes.push(u); }
      for (const u of foes) if ((u.pos.x - b.m.position.x) ** 2 + (u.pos.z - b.m.position.z) ** 2 < 9025) { far = false; break; }
    }
    b._kzParked = far;
    for (const u of b.group.units) {
      const on = far && u.alive && !u.gone && !u.name && !!u.shipBoat && !u.shipTransit?.active && !u.atk && !u.swing && !u.fleeing;
      if (!!u._kzPark === on) continue;
      if (on) { const ix = A.units.indexOf(u); if (ix < 0) continue; A.units.splice(ix, 1); park.push(u); u._kzPark = true; shed[u.team] = (shed[u.team] || 0) + 1; }
      else { const ix = park.indexOf(u); if (ix >= 0) park.splice(ix, 1); A.units.push(u); u._kzPark = false; u.warpedOnce = true;   /* 休む間も舟と一緒に動いた（audit.js の前の位置が古いだけで飛びではない） */ shed[u.team] = Math.max(0, (shed[u.team] || 0) - 1); }
    }
  }
}
// 12/12 重さ（持ち主 kizugawa）：見張りの舟ごとに毎コマ filter で配列を作り捨てて生きた者を数えていた→数えるだけ（結果は同じ）
function aliveUnder(units, n) { let k = 0; for (const u of units) if (u.alive && ++k >= n) return false; return true; }
const K0102KZJP = !/[?&]k0102kzjp=0(&|$)/.test(globalThis.location?.search || '');
function syncShipCrew(rt, b) {
  if (!b.group) return;
  if (b.boardPlank) {
    b.boardPoint.copy(shipFloor(b, b.boardLocal));
    const q = b.boardPoint, p = b.boardPlank;
    // 被弾しても、渡り始めた兵の足元から板だけを消さない。
    // 新たな乗り込みは元の被弾判定で止め、最後の一人が渡り終えたら外す。
    let crossing = false;
    if (b.damageStage) for (const u of b.group.units) {
      if (u.alive && u.shipTransit?.active) { crossing = true; break; }
    }
    p.visible = b.alive && b.landed && (!b.damageStage || crossing);
    if (p.visible) {
      boardingDirection.set(b.landing.x - q.x, DECK.y - q.y, b.landing.z - q.z);
      const length = boardingDirection.length();
      p.position.set((q.x + b.landing.x) / 2, (q.y + DECK.y) / 2 - 0.05, (q.z + b.landing.z) / 2);
      p.scale.set(0.85, 0.1, length);
      p.quaternion.setFromUnitVectors(boardingAxis, boardingDirection.normalize());
    }
  }
  b.group.anchor.x = b.exit && b.landed ? b.exit.x + (b.from === 's' ? 0 : 2) : b.x;
  b.group.anchor.z = b.exit && b.landed ? b.exit.z - (b.from === 's' ? 2 : 0) : b.z;
  b.group.fire = rt.flags.step >= 1 && !b.damageStage && !b.withdrawing && !rt.flags.ending;
  // 11/18 持ち主（描かずの probe：①の抜け駆けの八人は、乗り口へ着く前に舟の上で味方の鉄砲に撃ち尽くされ、本人の前へ一人しか来ない）：
  //   ①の間、抜け駆けの小早の者は舟の上では狙わせず（竹束の陰に伏せる）、甲板へ渡ってから斬り合う。
  if (b.rear && b.group) for (const u of b.group.units) {
    if (!u.alive || u.dying || u.woundOut) continue;
    // 12/12 13:55 UTC 一時間の持ち主（act bot 1345-3 の記録：①の抜け駆けの者が舟から甲板へ渡る間 (-11,-7) を、八m 先の鉄砲衆が撃ち落とし、
    //   七人が九秒で尽きて本人の前へ一人も来なかった）：①②の間は渡りかけの者も伏せた扱い（甲板へ足が着いてから狙える）。?k1212kzt=0 で前
    const onBoat = rt.flags.step < 3 && u.shipBoat === b && (!u.shipTransit?.active || K1212KZT);
    if (onBoat) { u.noTarget = true; u.raidHide = true; } else if (u.raidHide) { u.noTarget = false; u.raidHide = false; }
  }
  // 11/19 クラウド持ち主（act bot 287秒 board「崩れた部隊が、また戦っている」★ 三回）：乗り込んだ組が共通の崩れ（order flee）に入っても、
  //   甲板の乗り手は狙いを持ったまま斬り合っていた。崩れた乗り込みの組は、甲板の者も舟の者も得物を下ろして乗り口へ退く（一度だけ）
  if (b.exit && b.boarded && b.group.routed && !b.kzBoardFled) {
    b.kzBoardFled = true;
    for (const u of b.group.units) if (u.alive && !u.dying) { u.fleeing = true; u.target = null; u.atk = null; u.swing = null; }
  }
  // 11/21 クラウド持ち主（11/19 08:45 の act bot 365秒★「崩れた部隊が、また戦っている」が 01:39 の直しの後にも出た）：
  //   一度きりの退きでは、乗り口を渡りかけの者・まだ乗り込んでいない舟の組の者が、崩れの後に共通の頭で狙いを拾い直す。
  //   崩れた舟の組は一秒に一度見直し、狙いを持った者は得物を下ろして退く側へ入れる。
  if (b.group?.routed && !(b.kzRoutT > rt.t)) {
    b.kzRoutT = rt.t + 1;
    for (const u of b.group.units) if (u.alive && !u.dying && !u.fleeing && (u.target || u.atk)) { u.fleeing = true; u.target = null; u.atk = null; u.swing = null; }
  }
  // 舟上の持ち場と甲板での攻めを分ける。乗り口へ戻るだけの隊にしない。
  if (b.exit && b.boarded && !b.group.routed) {
    if (b.withdrawing) {
      b.group.order = 'retreat'; b.group.focus = null; b.group.dest = b.landing;
      b.group.anchor.x = b.landing.x; b.group.anchor.z = b.landing.z;
    } else if (rt.t >= (b.deckAimAt || 0)) {
      b.deckAimAt = rt.t + 1;
      let foe = null, nearest = Infinity;
      for (const u of rt.army.units) {
        if (!u.alive || u.team !== 0 || u.fleeing || u.woundOut || u.shipBoat || u.noTarget || Math.abs(u.pos.y - DECK.y) > 0.5 || u.pos.x < DECK.x0 || u.pos.x > DECK.x1 || u.pos.z < DECK.z0 || u.pos.z > DECK.z1) continue;
        // 10/31 敵は本人を他の者より狙う（同じ遠さなら本人へ。倍ほど離れていても本人を選ぶ）。
        // 大将船を撃つ段（4）は、大筒へ向かう本人を追い回さない。
        //   11/18 持ち主（act bot 段4の討ち取り0）：ただし大船がまだ筒先に来ない間は、大筒の前で待つ本人へ寄せる（撃てる時は追わない）。
        const waitGun = rt.flags.step === 4 && !rt.flags.bigSunk && !cannonTarget(rt.flags, rt.flags.guns[1]);
        // 11/18 持ち主（act bot ①の討ち取り1）：①の抜け駆けの小早の者は、甲板の水夫より本人を名指しで狙う（四倍離れていても本人へ）。
        const raidPick = b.rear && (rt.flags.step < 3 || K1224KZH && rt.flags.step === 6 && !rt.flags.kzHyoro?.done) ? 0.25 : 0.5;
        const d = Math.hypot(u.pos.x - b.exit.x, u.pos.z - b.exit.z) * (u.isPlayer && (rt.flags.step !== 4 || waitGun) ? raidPick : 1);
        if (d < nearest) { nearest = d; foe = u; }
      }
      b.group.order = 'attack'; b.group.focus = foe;
    }
    if (!b.withdrawing) {
      b.group.anchor.x = b.group.focus?.pos.x ?? (b.from === 's' ? 3.8 : -3.8);
      b.group.anchor.z = b.group.focus?.pos.z ?? 3.8;
    }
    // 11/18 クラウド持ち主（act bot 446秒 board (-3,-9)：乗り移った鉄砲5人が attack のまま一点に6組重なる★★。
    //   def.stackAllAttack は共通の散らし（depth_reserve.js の holdUnstack）が呼ばれず効いていなかった。共通の渦は甲板の外へ出すので戦の中で散らす）：
    //   甲板の上で四秒、半分より多く0.5m 内に重なったら、重なりの中心の周り（1.1m 間の渦）へ一人ずつ甲板の内で歩かせる。斬り合い中の者は触らない
    if (!b.withdrawing && rt.t >= (b.unstackAt || 0)) {
      b.unstackAt = rt.t + 1;
      const al = b.group.units.filter((u) => u.alive && !u.shipBoat && !u.shipTransit?.active && !u.fleeing && !u.woundOut && !u.downed && Math.abs(u.pos.y - DECK.y) < 0.5);
      let close = 0;
      for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) if ((al[i].pos.x - al[j].pos.x) ** 2 + (al[i].pos.z - al[j].pos.z) ** 2 < 0.25) close++;
      if (al.length < 3 || close <= al.length * 0.5) b.stackT = 0;
      else if (!b.stackT) b.stackT = rt.t;
      else if (rt.t - b.stackT >= 4) {
        b.stackT = 0;
        let cx = 0, cz = 0; for (const u of al) { cx += u.pos.x; cz += u.pos.z; } cx /= al.length; cz /= al.length;
        al.forEach((u, i) => {
          if (u.atk) return;
          const r = 1.1 * Math.sqrt(i + 0.5), a = i * 2.4;
          const q = { ...deckWay(u, { x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r }) };
          // 考えを間引かれた兵（qualityAbstract・farSim）は moveTo が効かないので、甲板の内へ直に置く（一回2.5mまで。371秒 gun7 の内6人がこれで散らなかった）
          if (u.qualityAbstract || u.farSim) { const dd = Math.hypot(q.x - u.pos.x, q.z - u.pos.z), k = dd > 2.5 ? 2.5 / dd : 1; u.pos.x += (q.x - u.pos.x) * k; u.pos.z += (q.z - u.pos.z) * k; }
          u.moveTo = q; u.aiT = 3;
        });
      }
    }
  }
  // 11/21 クラウド k365-03（K564・木津川口の更新：沖の舟の乗り手 千人ほどの足場を毎コマ全員置き直していた）：
  //   本人から九十m より先で、板を渡す途中でない舟は、乗り手の置き直しを三コマに一度に（舟は秒に一m ほどしか動かず、三コマの遅れは五cm）。近い舟は毎コマのまま
  // 11/21 12:50 クラウド定時の持ち主（act bot ★★★「兵が一息で飛んだ」546〜2202回・供船の兵と舟の毛利勢・すべて 0秒 brief）：
  //   乗り手は組の並び（舟の真ん中のまわり）に生まれ、最初の置き直しで舟の床の持ち場へ移る。間引きで最初の一回が二コマ目へずれると、
  //   見張り（audit.js）が生まれた所を覚えた後に七〜九m 動いて飛びに数えた。始めの一秒は間引かない（以後は同じ）
  if (rt.t > 1 && !b.boardPlank?.visible && !b.big && rt.player?.u) {
    const P = rt.player.u.pos;
    // 11/21 11:55 クラウド定時の持ち主：初めの一度は必ず置く（舟の芯に生まれた乗り手が二コマ待たされ、act bot の0秒で「兵が一息で飛んだ」六百回の元だった）
    // 11/21 15:30 クラウド定時の持ち主（act bot --mobile 619秒 flagship ★★★「兵が一息で飛んだ」13167回・供船の兵 (112,375)→(118,373)）：
    //   自船が向きを変えると海ごと回す（seaShift）ので、四百m 先の供船はひとコマに二m ほど動く。三コマに一度の置き直しでは乗り手が六m 遅れて跳んだ。
    //   前の置き直しから舟が二m より動いた時は、遠くても間引かない（止まった舟は今のまま三コマに一度）
    const moved = b._kzCrewX === undefined || (b.x - b._kzCrewX) ** 2 + (b.z - b._kzCrewZ) ** 2 > 4;
    // 11/21 22:00 クラウド定時の持ち主（K564・perf-cpu-prof 40秒：syncShipCrew 2.85ms／108ms〈4倍遅く〉）：乗り手を全員 army.parked へ外した沖の舟（_kzParked・百十m より先）は、
    //   動かない間の置き直しを六コマに一度に（揺れの上下は数cm・二m より動いた時は今までどおり間引かない）
    const every = b._kzParked ? 6 : 3;
    if (b._kzCrewDone && !moved && (b.x - P.x) ** 2 + (b.z - P.z) ** 2 > 8100 && ((rt.flags._kzCrewF || 0) + (b._kzCrewK ??= Math.floor(Math.random() * 6))) % every) return;
    b._kzCrewDone = true; b._kzCrewX = b.x; b._kzCrewZ = b.z;
  }
  const prevSync = b._kzSyncT ?? rt.t; b._kzSyncT = rt.t;   // 渡りの歩みの古い始めを見分ける（下の K1227KZTR）
  // 12/27 12:00 UTC 同じ持ち主（act bot 1154-2 の罠：t=836 帰る渡りが四十五秒止まったまま乗り口 (3,12) に残り、舟の床 (3,20) へ一コマで移った）：
  //   この舟の置き直しが〇・五秒より空いた時（戦の締め・余韻の間に置き直しが止まる）は、空いた間を渡りの歩みに数えず、止まった所から歩かせる（K1227KZRB）
  //   → 12/27 12:12 取り下げ：舟の置き直しは渡りの者が居ない間も空くので、始めの刻が今より先へずれ（歩みが負）、兵が百m 先へ飛んだ（act bot 1203 の罠）。入れない
  for (const u of b.group.units) {
    const tr = u.shipTransit;
    // 板を渡る途中で倒れた者を、歩行の補間で甲板や舟まで運ばない。
    // 倒れた位置と姿勢は兵の処理に任せ、接舷の待ちにも残さない。
    if (tr?.active && (!u.alive || u.gone || u.dying || u.woundOut)) {
      tr.active = false;
      u.shipBoat = null; u.shipPost = null; u.perch = null; u.moving = 0;
      continue;
    }
    if (!u.alive || (!u.shipBoat && !tr?.active)) continue;
    const q = u.shipPost, point = shipFloor(b, u.shipLocal);
    const x = point.x, z = point.z, y = point.y;
    if (K1227KZRB && tr && b.boardPoint) {
      const mid = b.boardPoint, docked = b.alive && b.landed && b.boardPlank?.visible && Math.hypot(mid.x - b.landing.x, mid.z - b.landing.z) < 12;
      if (tr.active && tr.returning && !docked && Math.hypot(u.pos.x - mid.x, u.pos.z - mid.z) > 2.5 && Math.abs(u.pos.y - DECK.y) < 0.6) {
        // 板の手前（甲板の側）で舟が離れた：甲板に残して退く者にする
        tr.active = false; u.shipBoat = null; u.shipPost = null; u.perch = null; u.moving = 0; u.moveTo = null; u.aiT = 0; u.fleeing = true;
        rt.flags._kzRbCut = (rt.flags._kzRbCut || 0) + 1;
        continue;
      }
      if (!tr.active && u.shipBoat === b && docked && rt.t > 1 && (u.pos.x - x) ** 2 + (u.pos.z - z) ** 2 > 9) {
        // 持ち場から離れて立つ乗り手：板を歩いて戻す
        tr.active = true; tr.returning = true; tr.start = rt.t; tr.seenT = rt.t; tr.dur = 0; tr.x = u.pos.x; tr.y = u.pos.y; tr.z = u.pos.z;
        tr.heading = u.heading; tr.stepped = false; rt.flags._kzRbWalk = (rt.flags._kzRbWalk || 0) + 1;
      }
    }
    // 12/27 11:15 UTC クラウド 木津川口の一時間の持ち主（act bot 1052 ★「兵が一息で飛んだ」退く舟の毛利勢〔flee〕：jump_trap で t=492 (4.3,11.8)→(4.3,18.7)・t=642 (-3.5,9.4)→(-10.9,9.4)、
    //   どちらも渡りの無い置き直し〔渡=-・舟=true〕で、乗り口（甲板の高さ）に居た者を舟の床の持ち場へ一コマで置いた）：
    //   舟に属しながら甲板の高さで持ち場から四m より離れている者は、その場から帰る渡り（板を秒に三・五m まで）を始める。人数・順・舟は同じ。?k1227kzsn=0 で前
    // 12/27 12:25 UTC 同じ持ち主（act bot 1154-2・1213 の罠 t=308・415・522・777：板の無い舟〈鉄砲・弓の舟〉に属したまま甲板の高さに立つ者が舟の床へ十五〜二十五m 一コマで移った）：
    //   板が無く歩いて戻れない舟の者が甲板 (持ち場から四m より先) に居たら、舟へ跳ばさず甲板で退く者に戻す（甲板の逃げる敵の扱いへ渡す・消さない）。K1227KZRB
    if (K1227KZRB && tr && !tr.active && !b.boardPoint && rt.t > 2 && u.pos.y > DECK.y - 0.6 && (u.pos.x - x) ** 2 + (u.pos.z - z) ** 2 > 16) {
      u.shipBoat = null; u.shipPost = null; u.perch = null; u.moving = 0; u.moveTo = null; u.aiT = 0; u.fleeing = true;
      rt.flags._kzRbDeck = (rt.flags._kzRbDeck || 0) + 1;
      continue;
    }
    if (K1227KZSN && tr && !tr.active && rt.t > 2 && q && b.boardPoint && u.pos.y > DECK.y - 0.6 && (u.pos.x - x) ** 2 + (u.pos.z - z) ** 2 > 16) {
      tr.active = true; tr.returning = true; tr.start = rt.t; tr.seenT = rt.t; tr.dur = 0; tr.x = u.pos.x; tr.y = u.pos.y; tr.z = u.pos.z;
      tr.heading = u.heading; tr.stepped = false;
    }
    if (tr.active) {
      // 12/27 06:15 UTC クラウド 木津川口の一時間の持ち主（18053 の★★「兵が一息で飛んだ」・POSLOG の罠：t=430 舟の毛利勢の鉄砲が渡り始めて七十五秒目に初めて置かれ、
      //   舟 (-11.9,-8.4) から乗り口 (-3.5,-8.4) へ一コマで移った。帰る渡り〔perch あり〕は warpGuard が跳ばしてよいに数えるので、余韻の (-4,-7)→(-12,-8) がそのまま見えた）：
      //   渡りの歩みは、この置き直しが見た時から数える。この舟の前の置き直しで見ていなかった者は、見ていなかった間（前に見た刻〜前の置き直し）だけ始めの刻を後ろへずらし、板を一・八秒で歩かせる
      //   （コマが重く刻が飛ぶ時は前の置き直しで見ているので、ずらさない）。人数・渡る順・板の長さは同じ。?k1227kztr=0 で前
      if (K1227KZTR) { if (tr.seenT != null && tr.seenT < prevSync - 1e-6) { tr.start += prevSync - tr.seenT; rt.flags._kzTrStale = (rt.flags._kzTrStale || 0) + 1; } tr.seenT = rt.t; }
      // 舟内で舳先へ進み、渡した板を上る。舟の奥から海の上を斜めに滑らせない。
      // 帰る時は同じ板を逆にたどる。乗り込みの時間と人数は保つ。
      const tx = tr.returning ? x : b.landing.x, tz = tr.returning ? z : b.landing.z, ty = tr.returning ? y : DECK.y;
      const mid = b.boardPoint;
      const first = Math.hypot(mid.x - tr.x, mid.y - tr.y, mid.z - tr.z);
      const last = Math.hypot(tx - mid.x, ty - mid.y, tz - mid.z);
      // 12/27 09:45 UTC クラウド 第二次木津川口の一時間の持ち主（act bot 0932 ★「兵が一息で飛んだ」623秒：退く舟の毛利勢〔flee〕が乗り口 (4,12)→舟 (4,21)）：
      //   帰船の歩みは道の長さに関わらず一・八秒だったので、板の口が遠い・舟が離れ始めた時は九m を一・八秒（秒に五〜七m）で滑った。
      //   帰る渡りだけ、秒に三・五m より速くならないよう歩む秒を延ばす（乗る渡り・人数・順は同じ・?k1227kzrw=0 で前）
      const dur = K1227KZRW && tr.returning ? Math.max(1.8, (tr.dur = Math.max(tr.dur || 0, (first + last) / 3.5))) : 1.8;
      const age = Math.min(1, (rt.t - tr.start) / dur);
      const walked = age * (first + last), next = walked >= first;
      const f = next ? Math.min(1, (walked - first) / Math.max(0.001, last)) : walked / Math.max(0.001, first);
      const sx = next ? mid.x : tr.x, sy = next ? mid.y : tr.y, sz = next ? mid.z : tr.z;
      const ex = next ? tx : mid.x, ey = next ? ty : mid.y, ez = next ? tz : mid.z;
      const heading = Math.atan2(ex - sx, ez - sz);
      const turn = Math.atan2(Math.sin(heading - tr.heading), Math.cos(heading - tr.heading));
      u.heading = tr.heading + turn * Math.min(1, age * 5);
      u.mesh.rotation.y = u.heading;
      q.x = sx + (ex - sx) * f; q.z = sz + (ez - sz) * f;
      q.y = sy + (ey - sy) * f;
      // 12/27 14:20 UTC クラウド 木津川口の一時間の持ち主（act bot 1350 の罠：t=285 乗る渡りが七十五秒止まった者が (-9.2,8.1)→(-3.5,8.1)、t=525 帰る渡り七十七秒止まりが (-3.5,9.4)→(-13.4,9.4) へ一コマで移った。
      //   渡りの歩みの始めの刻が古いまま置き直しに戻ると、歩んだはずの分を一度に足す）：一コマで二・五m より先へ置く時は置かず、今の所から渡りを歩き直す（人数・順・板・舟は同じ）。?k1227kzws=0 で前
      let wsRe = false;
      if (K1227KZWS && rt.t - tr.start > 0.2 && (q.x - u.pos.x) ** 2 + (q.z - u.pos.z) ** 2 > 6.25) {
        wsRe = true;
        tr.start = rt.t; tr.seenT = rt.t; tr.dur = 0; tr.x = u.pos.x; tr.y = u.pos.y; tr.z = u.pos.z; tr.heading = u.heading;
        q.x = u.pos.x; q.y = u.pos.y; q.z = u.pos.z; rt.flags._kzWs = (rt.flags._kzWs || 0) + 1;
      }
      u.pos.set(q.x, q.y, q.z); u.mesh.position.copy(u.pos);
      if (!tr.stepped && age >= 0.12) { tr.stepped = true; rt.army.play('stepWood', u.pos, 0.6); }
      if (age >= 1 && !wsRe) {
        rt.army.play('stepWood', u.pos, tr.returning ? 0.65 : 0.9);
        tr.active = false;
        if (tr.returning) u.shipBoat = b;
        else {
          u.shipBoat = null; u.shipPost = null; u.perch = null; u.target = null; u.moveTo = null; u.aiT = 0;
          // 板を渡る途中で退きの下知が出た者も、着いたら帰船する。
          if (b.withdrawing) u.fleeing = true;
        }
      }
    } else {
      q.x = x; q.z = z; q.y = y;
      // 1/02 16:00 UTC クラウド 木津川口の一時間の持ち主（台帳 20181 の未 ★「兵が一息で飛んだ」：act bot 0956-2 の 550秒 乃美宗勝 (-33,57)→(-26,38)・侍 (-47,70)→(-27,40)、
      //   0948 の罠 t=422 弓 (-6.1,-4.8)→(-22.3,10.7)。どれも渡り無し・舟=true の置き直し〔ここ〕で、持ち場から四m 超の者を舟の床へ一コマで置いた。
      //   上の二つの口〔KZRB・KZSN〕は甲板の高さの者だけで、甲板の西の際の外・海の上の者を拾わなかった）：本人から九十m 内の舟で、一度置いた後の乗り手が
      //   持ち場から四m より離れていたら、跳ばさずに秒に六m まで歩ませて寄せる（沖の舟・始めの置き・渡りは前の通り。人数・舟・順は同じ）。?k0102kzjp=0 で前
      const P = rt.player?.u?.pos, dx = x - u.pos.x, dz = z - u.pos.z, d2 = dx * dx + dz * dz;
      if (K0102KZJP && u._kzPS && P && d2 > 16 && (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2 < 8100) {
        const d = Math.sqrt(d2), k = Math.min(1, 6 * Math.max(1 / 60, Math.min(0.25, rt.t - prevSync)) / d);
        q.x = u.pos.x + dx * k; q.z = u.pos.z + dz * k; q.y = u.pos.y + (y - u.pos.y) * k;
        rt.flags._kzJp = (rt.flags._kzJp || 0) + 1;
      }
    }
    if (u.shipPost) {
      u._kzPS = true;
      u.perch = q; u.pos.set(q.x, q.y, q.z); u.mesh.position.copy(u.pos); u.moveTo = null;
      u.moving = tr.active ? 0.9 * Math.sin(Math.PI * Math.min(1, (rt.t - tr.start) / (tr.returning && tr.dur > 1.8 ? tr.dur : 1.8))) : 0;
    }
  }
}
// 船殻の長さと向きを含めて自船との重なりを解く。四つの軸を調べ、最短の方向へ戻す。
// 櫂や旗は含めず、接舷点の六メートルの間合いは保つ。毎コマの入れ物は作らない。
function stopShipOverlap(rt, b) {
  const large = b.big || b.supply, width = large ? 2.6 : 1.4, length = large ? 12 : 5.8;
  // どの向きでも届かない沖の舟は、三角関数と四軸の判定へ入れない。
  // 幅と長さの和は回転した船殻の広がり以上なので、接触する舟は必ず元の判定へ通る。
  if (Math.abs(b.x) > 5.5 + width + length || Math.abs(b.z) > 13 + width + length) return;
  const sn = Math.sin(b.m.rotation.y), cs = Math.cos(b.m.rotation.y);
  let depth = Infinity, pushX = 0, pushZ = 0;
  for (let axis = 0; axis < 4; axis++) {
    const ax = axis === 0 ? 1 : axis === 1 ? 0 : axis === 2 ? cs : sn;
    const az = axis === 0 ? 0 : axis === 1 ? 1 : axis === 2 ? -sn : cs;
    const center = b.x * ax + b.z * az;
    const radius = 5.5 * Math.abs(ax) + 13 * Math.abs(az) +
      width * Math.abs(cs * ax - sn * az) + length * Math.abs(sn * ax + cs * az);
    const overlap = radius - Math.abs(center);
    if (overlap <= 0) return;
    if (overlap < depth) { depth = overlap; pushX = ax * (center < 0 ? -1 : 1); pushZ = az * (center < 0 ? -1 : 1); }
  }
  b.x += pushX * depth; b.z += pushZ * depth;
  b.m.position.x = b.x; b.m.position.z = b.z;
  if (b.bumpAt === undefined || rt.t - b.bumpAt > 6) {
    b.bumpAt = rt.t; rt.army.play('wood', b.m.position, 0.9);
  }
}

function shipMove(b, dt, speed) {
  const dx = b.t.x - b.x, dz = b.t.z - b.z, d = Math.hypot(dx, dz);
  if (d < 0.7) return true;
  const turn = Math.atan2(Math.sin(Math.atan2(dx, dz) - b.m.rotation.y), Math.cos(Math.atan2(dx, dz) - b.m.rotation.y));
  b.m.rotation.y += Math.max(-dt * 0.35, Math.min(dt * 0.35, turn));
  const near = d < 6;
  const advance = Math.min(d, dt * speed) * (near ? 1 : Math.max(0, Math.cos(turn)));
  b.x += (near ? dx / d : Math.sin(b.m.rotation.y)) * advance; b.z += (near ? dz / d : Math.cos(b.m.rotation.y)) * advance;
  b.m.position.x = b.x; b.m.position.z = b.z;
  return false;
}

// 関船は小早より長く幅広い。低い屋形、板の垣立と多い櫓で姿を分ける。
let SEK = null;
function sekibune(furled = false) {
  const M = shipMats(), R = rigParts();
  if (!SEK) SEK = loftHull(-10, 12, z => 2.6 * (z > 6 ? 0.08 + 0.92 * Math.sqrt(Math.max(0, (12 - z) / 6)) : z < -8 ? 0.85 : 1), z => 1.45 + Math.max(0, z - 6) * 0.12, -1.1, 14);
  const g = new THREE.Group();
  const F3 = fune3dGeo('seki');   // 12/25 Blender の関船（水押・楯板と狭間・屋形）
  if (F3) g.add(new THREE.Mesh(F3, funeMat())); else {
  g.add(new THREE.Mesh(SEK, M.board));
  const deck = new THREE.Mesh(R.box, M.wood); deck.scale.set(4.8, 0.16, 17); deck.position.set(0, 1.3, -0.8); g.add(deck);
  // 毛利の安宅船（reports/ref/cg/ataka2 の下の写し）：舷に狭間を切った楯板、艫寄りに板壁の二重の矢倉と板葺きの屋根。
  // 鉄は張らない（木の安宅）。楯板と屋根の形は全艘で共有する
  for (const sd of [-1, 1]) g.add(tateWall(sd * 2.45, -9, sd * 2.45, 7, 1.35, 1.1, M));
  g.add(tateWall(-2.3, -9.2, 2.3, -9.2, 1.35, 1.1, M));
  const hut = new THREE.Mesh(R.box, M.board); hut.scale.set(3.8, 1.7, 4.6); hut.position.set(0, 2.2, -6); g.add(hut);
  const r1 = hipRoof(4.8, 5.6, 0.8, M); r1.position.set(0, 3.05, -6); g.add(r1);
  const up = new THREE.Mesh(R.box, M.board); up.scale.set(2.6, 1.3, 3.0); up.position.set(0, 4.15, -6); g.add(up);
  const win = new THREE.Mesh(R.box, M.black); win.scale.set(2.64, 0.35, 1.6); win.position.set(0, 4.3, -6); g.add(win);
  const r2 = hipRoof(3.6, 4.0, 1.1, M, true); r2.position.set(0, 4.8, -6); g.add(r2);
  }
  addOars(g, 0, 2.5, -7.5, 6, 10, 4.4); addSail(g, 1, 5.6, 5, 5.7, furled); addWake(g, 2.6, 22);
  // 毛利の旗は小早と同じ材質を使う。
  if (!R.flagMat) R.flagMat = new THREE.MeshStandardMaterial({ map: flagTexture('mori'), side: THREE.DoubleSide, roughness: 0.9 });
  if (!R.flagGeo) R.flagGeo = shipFlagGeometry(0.6, 1.6);
  const flag = new THREE.Mesh(R.flagGeo, R.flagMat); flag.position.set(0, 5.6, -9.4); flag.rotation.y = Math.PI / 2; g.add(flag);
  const pole = new THREE.Mesh(R.pole, M.dark); pole.scale.y = 6.4; pole.position.set(0, 3.4, -9.4); g.add(pole);
  return mergeShip(g, F3 ? (furled ? 'sekiFurledF3' : 'sekiF3') : furled ? 'sekiFurled2' : 'seki2');
}
// 船団の同じ部品は一度に描く。元の船は残し、沈没・帆・旗・乗り込みの動きを読む。
// 行列と見える部品の一覧は準備時に確保し、描く直前だけ元の部品を隠す。
function batchFleet(rt) {
  const F = rt.flags, ships = new Set([...F.far, ...(F.mass || []), ...F.escorts.map(b => b.m), ...F.seaShips.map(b => b.m)]);
  const groups = new Map(), hidden = [];
  // 12/12 重さ：部品（約四千）ごとに親を根まで辿り視野を照らしていた（PC で一コマ約2.2ms）。
  // 舟ごとに一度だけ「見えるか・視野に入るか」を出し、視野の外の舟の部品は照らさずに省く（部品ごとの照らしは視野の中の舟だけ）
  const shipList = [...ships], shipOf = new Map(), shipR = new Float32Array(shipList.length), shipC = [];
  const inv0 = new THREE.Matrix4(), sp0 = new THREE.Sphere();
  shipList.forEach((ship, si) => {
    ship.updateMatrixWorld(true); inv0.copy(ship.matrixWorld).invert();
    const box = new THREE.Box3(); let any = false;
    ship.traverse(o => {
      if (!o.isMesh || Array.isArray(o.material) || o.userData.camNear || o.userData.camBlock) return;
      if (!shipOf.has(o)) shipOf.set(o, si);
      let s = null;
      if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); s = o.boundingSphere; }
      else { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); s = o.geometry.boundingSphere; }
      if (!s || !(s.radius >= 0)) { shipR[si] = Infinity; return; }
      sp0.copy(s).applyMatrix4(o.matrixWorld).applyMatrix4(inv0); box.expandByPoint(sp0.center.clone().addScalar(sp0.radius)); box.expandByPoint(sp0.center.clone().addScalar(-sp0.radius)); any = true;
    });
    const c = new THREE.Vector3(); let r = shipR[si];
    if (any && r !== Infinity) { box.getCenter(c); r = box.getSize(new THREE.Vector3()).length() * 0.5 + 4; } else r = Infinity;   // 四m は帆・旗・櫂の揺れの分
    shipC.push(c); shipR[si] = r;
  });
  const shipState = new Uint8Array(shipList.length);   // 0＝まだ 1＝隠れ 2＝視野の外 3＝視野の中
  for (const ship of ships) ship.traverse(o => {
    if (!o.isMesh || Array.isArray(o.material) || o.userData.camNear || o.userData.camBlock) return;
    const isCrew = T12CREW && CREW?.ready && (o.geometry === CREW.ready || o.geometry === CREW.far);
    const key = (isCrew ? 'crew' : o.geometry.uuid) + '|' + o.material.uuid + '|' + o.castShadow + '|' + o.receiveShadow;
    let list = groups.get(key);
    if (!list) { list = []; groups.set(key, list); }
    list.push(o);
  });
  const batches = [];
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const first = list[0], capacity = list.reduce((n, o) => n + (o.isInstancedMesh ? o.count : 1), 0);
    const make = (geo) => {
      const mesh = new THREE.InstancedMesh(geo, first.material, capacity);
      mesh.userData.noFreeze = true;
      mesh.castShadow = first.castShadow; mesh.receiveShadow = first.receiveShadow;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.count = 0;
      rt.scene.add(mesh); return mesh;
    };
    const crew = T12CREW && CREW?.ready && (first.geometry === CREW.ready || first.geometry === CREW.far);
    batches.push({ list, mesh: make(crew ? CREW.ready : first.geometry), far: crew ? make(crewFarGeo()) : null, sis: Int32Array.from(list, o => shipOf.get(o)) });
  }
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), local = new THREE.Matrix4(), world = new THREE.Matrix4(), sp = new THREE.Sphere();
  const fleetInView = (o) => {
    if (!o.frustumCulled) return true;
    let s;
    if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); s = o.boundingSphere; }
    else { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); s = o.geometry.boundingSphere; }
    if (!s || !(s.radius >= 0)) return true;
    sp.copy(s).applyMatrix4(o.matrixWorld); sp.radius += 18;
    return fr.intersectsSphere(sp);
  };
  const before = rt.scene.onBeforeRender, after = rt.scene.onAfterRender;
  rt.scene.onBeforeRender = function (r, sc, cam, target) {
    before.call(this, r, sc, cam, target);
    fr.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    hidden.length = 0;
    shipState.fill(0);
    for (const { list, mesh, far, sis } of batches) {
      let n = 0, nf = 0;
      for (let k = 0; k < list.length; k++) {
        const o = list[k], si = sis[k], ship = shipList[si];
        let st = shipState[si];
        if (!st) {
          let v = true;
          for (let p = ship; v && p; p = p.parent) v = p.visible;
          if (!v) st = 1;
          else if (shipR[si] === Infinity) st = 3;
          else { sp.center.copy(shipC[si]).applyMatrix4(ship.matrixWorld); sp.radius = shipR[si] * ship.matrixWorld.getMaxScaleOnAxis() + 18; st = fr.intersectsSphere(sp) ? 3 : 2; }
          shipState[si] = st;
        }
        if (st === 1) continue;
        let visible = o.visible;
        for (let p = o.parent; visible && p && p !== ship; p = p.parent) visible = p.visible;
        if (!visible || o.material !== mesh.material) continue;
        // 帆や船が視野の外なら、束にも入れない。兵の数や動きには触れない。
        // 11/22 K564：止めてあった視野外の省きを戻す。影が画面の端から急に消えないよう、玉を十八m 太らせて照らす
        if (st === 3 && fleetInView(o)) {
          if (o.isInstancedMesh) {
            for (let i = 0; i < o.count; i++) {
              o.getMatrixAt(i, local); world.multiplyMatrices(o.matrixWorld, local);
              if (far && o.geometry === CREW.far) far.setMatrixAt(nf++, world); else mesh.setMatrixAt(n++, world);
            }
          } else mesh.setMatrixAt(n++, o.matrixWorld);
        }
        hidden.push(o); o.visible = false;
      }
      // 12/12 重さ：使った所だけ送る（毎コマ全部の枠＝約四千の行列を送っていた）。空のままの束は送らない
      if (n > 0) { const im = mesh.instanceMatrix; im.clearUpdateRanges(); im.addUpdateRange(0, n * 16); im.needsUpdate = true; }
      mesh.count = n;
      if (far) { if (nf > 0) { const im = far.instanceMatrix; im.clearUpdateRanges(); im.addUpdateRange(0, nf * 16); im.needsUpdate = true; } far.count = nf; }
    }
  };
  rt.scene.onAfterRender = function (r, sc, cam) {
    for (const o of hidden) o.visible = true;
    hidden.length = 0;
    after.call(this, r, sc, cam);
  };
  const dispose = rt.dispose;
  rt.dispose = function () {
    for (const o of hidden) o.visible = true;
    hidden.length = 0;
    for (const { mesh, far } of batches) { mesh.dispose(); far?.dispose(); }
    dispose.call(this);
  };
}
// 遠くの船団の舟は、動かない部品（盾板・甲板・船体・帆柱など）を材質ごとに一つの形へまとめる（一艘 20 回ほど描いていた）。
// 旗・帆・櫂・波・乗員は動くので元のまま。舟ごとの位置・向き・沈みは舟の入れ物で動かすので変わらない
const SHIP_MERGED = new Map();
let SHIP_PLAIN = null;
// 形・材質の識別子を鍵にする表は、戦を作り直すたびに別の項目になる。
// 本番の片付けで場面の形を返した後、表だけに残った形と長い鍵も手放す。
function disposeShipCaches() {
  const geometries = new Set([...SHIP_PARTS.values(), ...SHIP_MERGED.values(), ...TATE_GEO.values()]);
  SHIP_PARTS.clear(); SHIP_MERGED.clear(); TATE_GEO.clear();
  for (const geometry of geometries) geometry.dispose();
}
function flattenTate(g) {
  // 11/29 クラウド 木津川口の持ち主（K564）：楯板（tateWall）は一枚ごとに板・笠木・柱・綱の四回描いていた。
  //   舟の入れ物へ直に移し（柱の束は一本ずつに戻す）、材質ごとのまとめに入れる。遠い舟では舟の形ごとの束にも入る。
  for (const w of g.children.filter((c) => c.userData?.tateWall && !c.isMesh)) {
    w.updateMatrix();
    for (const c of [...w.children]) {
      if (c.isInstancedMesh) {
        const M4 = new THREE.Matrix4();
        for (let i = 0; i < c.count; i++) {
          c.getMatrixAt(i, M4); const one = new THREE.Mesh(c.geometry, c.material);
          one.matrixAutoUpdate = true; M4.premultiply(w.matrix); M4.decompose(one.position, one.quaternion, one.scale);
          one.castShadow = c.castShadow; one.receiveShadow = c.receiveShadow; g.add(one);
        }
        w.remove(c);
      } else { c.updateMatrix(); c.matrix.premultiply(w.matrix); c.matrix.decompose(c.position, c.quaternion, c.scale); w.remove(c); g.add(c); }
    }
    g.remove(w);
  }
}
function compactShip(g) {
  flattenTate(g);
  // 波（四枚）は見える見えないが舟ごとに一緒なので、一枚の形にまとめる
  const W = g.userData.wakes;
  if (W && W.length > 1) {
    const sig = 'wake|' + W.map((m) => { m.updateMatrix(); return Array.from(m.matrix.elements, (v) => v.toFixed(3)).join(','); }).join('|');
    let geo = SHIP_MERGED.get(sig);
    if (!geo) { geo = mergeGeometries(W.map((m) => (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix))); if (geo) SHIP_MERGED.set(sig, geo); }
    if (geo) {
      const one = new THREE.Mesh(geo, W[0].material); one.visible = W[0].visible; one.castShadow = false;
      for (const m of W) g.remove(m);
      g.add(one); g.userData.wakes = [one];
    }
  }
  const keep = new Set([g.userData.flag, g.userData.sail, ...(g.userData.wakes || [])]);
  const groups = new Map();
  for (const m of g.children) {
    if (!m.isMesh || m.isInstancedMesh || keep.has(m) || m.children.length) continue;
    const at = m.geometry.attributes, key = Object.keys(at).sort().join(',');
    if (!at.position || !at.normal) continue;
    // 絵の無い木の色（木・黒木）は、頂点の色で一つの材質にまとめる
    const mt = m.material, plain = mt.isMeshStandardMaterial && !mt.map && mt.roughness === 0.9 && !mt.metalness && mt.side === THREE.FrontSide && !mt.transparent && !mt.vertexColors;
    const k = (plain ? 'plain' : mt.uuid) + '|' + key;
    (groups.get(k) || groups.set(k, []).get(k)).push(m);
  }
  for (const [k, list] of groups) {
    const plain = k.startsWith('plain|');
    if (list.length < 2) continue;
    // 同じ並びの舟（小早・関船）は形を一つだけ作って使い回す
    const sig = list.map((m) => { m.updateMatrix(); return m.geometry.uuid + m.material.uuid + Array.from(m.matrix.elements, (v) => v.toFixed(3)).join(','); }).join('|');
    let geo = SHIP_MERGED.get(sig);
    if (!geo) {
      geo = mergeGeometries(list.map((m) => {
        const q = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix);
        if (plain) { const c = m.material.color, n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } q.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
        return q;
      }));
      if (!geo) continue;
      SHIP_MERGED.set(sig, geo);
    }
    if (plain && !SHIP_PLAIN) SHIP_PLAIN = shipHaze(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
    const one = new THREE.Mesh(geo, plain ? SHIP_PLAIN : list[0].material);
    one.castShadow = list.some((m) => m.castShadow); one.receiveShadow = list.some((m) => m.receiveShadow);
    for (const m of list) g.remove(m);
    g.add(one);
  }
  shipSeaHaze(g);
  g.userData.statics = g.children.filter((m) => m.isMesh && !m.isInstancedMesh && !keep.has(m) && !m.children.length);
}
function shipFarCut(g, cut) {
  if (!!g.userData.farCut === cut) return;
  g.userData.farCut = cut;
  const parts = [g.userData.rowing?.mesh, g.userData.crew, g.userData.flag, ...(g.userData.wakes || []), ...(g.userData.statics || [])];
  for (const m of parts) if (m) m.layers.mask = cut ? 0 : 1;
}
// 沖の舟（遠い形にした舟）の船体と木の部品は、舟の形ごとに一つの束で描く（一艘ずつ二、三回描いていた）。
// 舟の位置・揺れ・向きは毎コマの舟の入れ物の行列を写すので、動きは元のまま
const _shipM = new THREE.Matrix4();
function shipInstBegin(F) { for (const e of (F.shipInst || (F.shipInst = new Map())).values()) e.n = 0; }
function shipInstPut(rt, F, g) {
  if (!g.userData.farCut || !g.userData.statics) return;
  g.updateMatrixWorld();
  for (const m of g.userData.statics) {
    const k = m.geometry.uuid + m.material.uuid;
    let e = F.shipInst.get(k);
    if (!e) {
      const im = new THREE.InstancedMesh(m.geometry, m.material, 40);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; im.castShadow = m.castShadow;
      rt.scene.add(im); e = { im, n: 0 }; F.shipInst.set(k, e);
    }
    if (e.n >= 40) { m.layers.mask = 1; continue; }
    _shipM.multiplyMatrices(g.matrixWorld, m.matrix); e.im.setMatrixAt(e.n++, _shipM);
  }
}
function shipInstEnd(F) { for (const e of F.shipInst.values()) { e.im.count = e.n; if (e.n) e.im.instanceMatrix.needsUpdate = true; } }
// 火の壺と煙は三か所分を先に用意し、飛ぶ時と消火後にも使い回す。
function prepareHouroku(rt) {
  const R = rigParts(), D = R.dummy;
  // 球の輪郭を空へ並べず、縁がほどける煙を三か所で共有する。
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d'), haze = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  haze.addColorStop(0, 'rgba(255,255,255,0.9)');
  haze.addColorStop(0.35, 'rgba(255,255,255,0.6)');
  haze.addColorStop(0.7, 'rgba(255,255,255,0.18)');
  haze.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = haze; ctx.fillRect(0, 0, 64, 64);
  const smokeMap = new THREE.CanvasTexture(canvas);
  const smokeMat = new THREE.MeshBasicMaterial({ map: smokeMap, color: 0x716b62, transparent: true, opacity: 0.36, depthWrite: false });
  const steamMat = new THREE.MeshBasicMaterial({ map: smokeMap, color: 0xd5d9d2, transparent: true, opacity: 0.3, depthWrite: false });
  const smokeGeo = new THREE.PlaneGeometry(2, 2), potGeo = new THREE.SphereGeometry(0.28, 8, 5);
  const potMat = new THREE.MeshStandardMaterial({ color: 0x8c4d2f, roughness: 1 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffb43a }), flameGeo = new THREE.ConeGeometry(0.15, 0.65, 5);
  rt.flags.houroku = [];
  for (let i = 0; i < 3; i++) {
    const pot = new THREE.Group(); pot.add(new THREE.Mesh(potGeo, potMat));
    const flame = new THREE.Mesh(flameGeo, flameMat); flame.position.y = 0.4; pot.add(flame);
    const smoke = new THREE.InstancedMesh(smokeGeo, smokeMat, 6), steam = new THREE.InstancedMesh(smokeGeo, steamMat, 6);
    smoke.instanceMatrix.setUsage(THREE.DynamicDrawUsage); steam.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    smoke.frustumCulled = steam.frustumCulled = false;
    for (let j = 0; j < 6; j++) { D.position.set(0, -100, 0); D.rotation.set(0, 0, 0); D.scale.setScalar(0); D.updateMatrix(); smoke.setMatrixAt(j, D.matrix); steam.setMatrixAt(j, D.matrix); }
    pot.visible = smoke.visible = steam.visible = false; rt.scene.add(pot, smoke, steam);
    rt.flags.houroku.push({ pot, smoke, steam, start: -1, dousedAt: -1 });
  }
  const dispose = rt.dispose;
  rt.dispose = function () {
    smokeMap.dispose(); smokeGeo.dispose(); smokeMat.dispose(); steamMat.dispose();
    for (const h of this.flags.houroku) { h.smoke.dispose(); h.steam.dispose(); }
    dispose.call(this);
  };
}
function updateHouroku(rt, t) {
  const F = rt.flags, D = rigParts().dummy;
  for (let i = 0; i < F.houroku.length; i++) {
    const h = F.houroku[i]; if (h.start < 0) continue;
    const q = F.fl[i], age = rt.t - h.start, u = Math.min(1, age / 1.2);
    h.pot.visible = u < 1 && !S.reduceMotion;
    h.pot.position.set(q.x + (h.fromX - q.x) * (1 - u), DECK.y + 0.3 + 12 * Math.sin(Math.PI * u), q.z + (h.fromZ - q.z) * (1 - u));
    h.pot.rotation.z = t * 3;
    const steamAge = h.dousedAt < 0 ? -1 : rt.t - h.dousedAt;
    h.smoke.visible = age >= 1.2 && !q.doused; h.steam.visible = steamAge >= 0 && steamAge < 4;
    for (let j = 0; j < 6; j++) {
      const f = S.reduceMotion ? j / 6 : (t * 0.18 + j / 6) % 1;
      // 視点へ向ける板の行列も、既存の入れ物で更新する。
      D.quaternion.copy(rt.camera.quaternion); D.position.set(q.x + f * 3.8, DECK.y + 1 + f * 6, q.z + f * 1.5);
      D.scale.setScalar((0.3 + f * 1.5) * Math.sin(Math.PI * f)); D.updateMatrix(); h.smoke.setMatrixAt(j, D.matrix);
      D.position.set(q.x + j * 0.16, DECK.y + 0.3 + (S.reduceMotion ? 0 : Math.max(0, steamAge) * 0.7) + j * 0.15, q.z);
      D.scale.setScalar(Math.max(0, 1 - Math.max(0, steamAge) / 4) * (0.45 + j * 0.1)); D.updateMatrix(); h.steam.setMatrixAt(j, D.matrix);
    }
    h.smoke.instanceMatrix.needsUpdate = h.steam.instanceMatrix.needsUpdate = true;
  }
}

// 沖の撃ち合い（見せるだけ。手柄・当たり・兵には触れない）。開戦から、毛利の関船が大筒・大鉄砲を放つ白煙と火、
// 小早が投げる焙烙の火の玉が、自船の西の水面へ落ちて燃える（10/29 採点：25秒の画面に大筒の煙も焙烙の火も無かった）。
// 形と材質は開戦時に一度だけ作り、玉と閃光は三つずつ使い回す。間合いと数は推定。
function seaAmbientInit(rt) {
  const F = rt.flags;
  const flashMat = new THREE.MeshBasicMaterial({ color: 0xffd08a, transparent: true, opacity: 0.9, depthWrite: false, fog: false });
  const ballMat = new THREE.MeshBasicMaterial({ color: 0xff8a2a, fog: false });
  const flashGeo = new THREE.SphereGeometry(1, 8, 5), ballGeo = new THREE.SphereGeometry(0.28, 8, 6);
  const mk = (g, m) => { const o = new THREE.Mesh(g, m); o.visible = false; o.renderOrder = 3; rt.scene.add(o); return o; };
  F.seaAmb = { gunAt: rt.t + 3, potAt: rt.t + 5, k: 0, flashes: [0, 1, 2].map(() => ({ m: mk(flashGeo, flashMat), at: -9 })),
    pots: [0, 1, 2].map(() => ({ m: mk(ballGeo, ballMat), start: -9, from: { x: 0, z: 0 }, to: { x: 0, z: 0 }, trailAt: 0 })) };
}
function seaAmbient(rt, dt) {
  const F = rt.flags, A = F.seaAmb; if (!A) return;
  // 新しい発射だけでなく、飛んでいる焙烙と閃光も締めで止める。
  if (F.ending || rt.over) {
    for (const f of A.flashes) f.m.visible = false;
    for (const h of A.pots) { h.m.visible = false; h.landed = true; }
    return;
  }
  const on = F.step >= 1 && F.step <= 4 && !F.bigSunk && !F.ending && !rt.over;
  const P = rt.player.u.pos;
  // 大筒・大鉄砲：沖の関船か小早の舷から白煙と閃光。二・三秒おきに、自船から四十〜二百歩の船だけ。
  if (on && rt.t >= A.gunAt) {
    A.gunAt = rt.t + 1.3 + Math.random() * 0.9;
    // 近い舟は乗員の実射だけで煙と音を出す。飾りを重ねると、射手のいない舟まで撃ち、
    // 三重の白煙が甲板へ流れて海と敵を隠す（全戦の四方確認）。沖の軽い船だけを順に選ぶ。
    let m = null;
    for (let i = 0; i < F.far.length; i++) {
      const ship = F.far[(A.k + i) % F.far.length], p = ship.position;
      const d = Math.hypot(p.x - P.x, p.z - P.z);
      if (!ship.userData.departed && d > 40 && d < 200) { m = p; A.k = (A.k + i + 1) % F.far.length; break; }
    }
    if (m) {
      const dx = P.x - m.x, dz = P.z - m.z, L = Math.hypot(dx, dz) || 1;
      const x = m.x + dx / L * 3, z = m.z + dz / L * 3;
      rt.army.smoke(x, 2.2, z, dx / L, dz / L, 2);
      const f = A.flashes[A.k % 3]; f.at = rt.t; f.m.position.set(x, 2.3, z);
      if (L < 120) rt.army.play('volley', { x, y: 2, z }, 0.5);
    }
  }
  for (const f of A.flashes) { const a = rt.t - f.at; f.m.visible = !S.reduceMotion && a >= 0 && a < 0.18; if (f.m.visible) f.m.scale.setScalar(0.9 + a * 6); }
  // 焙烙：近い小早から火の玉が弧を描き、自船の西の水面へ落ちて燃える（数秒で消える）。
  if (on && rt.t >= A.potAt) {
    A.potAt = rt.t + 2.8 + Math.random() * 1.4;
    const src = F.boats.find((b) => b.alive && !b.damageStage && !b.withdrawing && !b.group?.routed && b.group?.units.some((u) => u.alive && !u.gone && !u.dying && !u.fleeing && !u.woundOut && u.shipBoat === b && !u.shipTransit?.active) && !b.big && !b.supply && Math.hypot(b.x - P.x, b.z - P.z) < 90) || F.far
      .find((m) => !m.userData.departed && Math.hypot(m.position.x - P.x, m.position.z - P.z) < 120)?.position;
    const h = A.pots.find((q) => rt.t - q.start > 2.4);
    if (src && h) {
      h.start = rt.t; h.from.x = src.x; h.from.z = src.z;
      h.to.x = DECK.x0 - 4 - Math.random() * 7; h.to.z = P.z + 2 + Math.random() * 10;   // 屋形の西の通路から見える沖寄りの水面
      h.landed = false;
    }
  }
  for (const h of A.pots) {
    const age = rt.t - h.start, u = age / 1.6;
    h.m.visible = u >= 0 && u < 1;
    if (h.m.visible) {
      h.m.position.set(h.from.x + (h.to.x - h.from.x) * u, 1.5 + 14 * Math.sin(Math.PI * u), h.from.z + (h.to.z - h.from.z) * u);
      if (rt.t >= h.trailAt) { h.trailAt = rt.t + 0.12; rt.army.smoke(h.m.position.x, h.m.position.y, h.m.position.z, 0, 0, 0.3); }
    } else if (u >= 1 && !h.landed && h.start > 0) {
      h.landed = true;
      rt.army.play('houroku', { x: h.to.x, y: 0.5, z: h.to.z }, 0.6);
      rt.army.smoke(h.to.x, 0.6, h.to.z, 0, 0, 2);
      // 11/6 fixc0504（kaito 八1・四6・critic60「炎が何も無い海の上に浮いて燃えている」）：海へ落ちた焙烙は燃やさず、湯気と水柱だけ。
      //   甲板（自船の板の上）に落ちた時だけ、板の上で四秒半燃える。
      if (Math.abs(h.to.x) < DECK.x1 && h.to.z > DECK.z0 && h.to.z < DECK.z1) {
        const fire = rt.world.addFire(h.to.x, h.to.z, { h: DECK.y + 0.3 - rt.world.heightAt(h.to.x, h.to.z), size: 1.6, smoke: false });
        rt.after(4.5, () => rt.world.removeFire(fire));
      } else if (F.cannonSplash) {
        F.cannonSplash.at = rt.t;
        F.cannonSplash.mesh.position.set(h.to.x, 0.5, h.to.z);
      }
    }
  }
}
// 大筒：青銅色の筒（尾栓の玉・帯・筒口の張り出し）を、木の台に載せる。筒は -x（西の舷の外）を向く
let GUNG = null;
function taihou(M) {
  if (!GUNG) {
    const prof = [[0, -1.7], [0.22, -1.72], [0.3, -1.6], [0.38, -1.45], [0.4, -1.3], [0.36, -1.2], [0.36, 0.9], [0.33, 1.0], [0.3, 1.1], [0.3, 1.45], [0.36, 1.55], [0.37, 1.68], [0.2, 1.7], [0.16, 1.4], [0.15, -1.0]];
    GUNG = { barrel: new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 14), band: new THREE.TorusGeometry(0.39, 0.065, 5, 14), bed: new THREE.BoxGeometry(2.6, 0.5, 1.1), cheek: new THREE.BoxGeometry(1.4, 0.7, 0.18), soot: new THREE.TorusGeometry(0.26, 0.09, 5, 14), fuse: new THREE.CylinderGeometry(0.025, 0.025, 0.25, 4) };
  }
  const g = new THREE.Group();
  const b = new THREE.Mesh(GUNG.barrel, M.copper); b.rotation.z = Math.PI / 2; g.add(b);
  for (const y of [-0.9, 0, 0.8]) { const r = new THREE.Mesh(GUNG.band, M.iron); r.rotation.y = Math.PI / 2; r.position.x = -y; g.add(r); }
  const soot = new THREE.Mesh(GUNG.soot, M.black); soot.rotation.y = Math.PI / 2; soot.position.x = -1.68; g.add(soot);
  const vent = new THREE.Mesh(rigParts().box, M.iron); vent.scale.set(0.18, 0.08, 0.18); vent.position.set(1.15, 0.34, 0); g.add(vent);
  const hole = new THREE.Mesh(rigParts().box, M.black); hole.scale.set(0.055, 0.012, 0.055); hole.position.set(1.15, 0.385, 0); g.add(hole);
  for (const x of [-0.65, 1.15]) { const brace = new THREE.Mesh(rigParts().box, M.wood); brace.scale.set(0.22, 0.24, 1.25); brace.position.set(x, -0.75, 0); g.add(brace); }
  const fuse = new THREE.Mesh(GUNG.fuse, M.rope); fuse.position.set(1.2, 0.4, 0); fuse.rotation.z = -0.3; g.add(fuse);
  const bed = new THREE.Mesh(GUNG.bed, M.dark); bed.position.set(0.3, -0.7, 0); g.add(bed);
  for (const sd of [-1, 1]) { const c = new THREE.Mesh(GUNG.cheek, M.wood); c.position.set(0.5, -0.3, sd * 0.45); g.add(c); }
  for (const m of g.children) m.castShadow = m.material !== RIG?.foamMat;
  return g;
}

// 信長公記巻十一・多聞院日記・九鬼御伝記。六艘を三艘ずつ二手に分ける。
// 将船は九鬼。二手の船を預かった将の名と船の細かな順、毛利の各手の将は史料で確かめられない（11/6：裏付けの無い名は出さない）。
// 兵数は船数から置いた遊びの目安。南西から来る六百余艘を四手の影で表す。
const JIN = [
  rosterPlan('三艘ずつ二手', 0, { x: 0, z: 0 }, -Math.PI / 4, [
    ['kuki', '大将船', '九鬼嘉隆', 120, 1, 4, 'oda', 'kuki', 0, { ships: 1, bind: 'kuki' }],
    ['yagosukeA', '一の手の供船', '九鬼の手の者（名は不明）', 120, 38, -42, 'oda', 'kuki', 0, { ships: 1, bind: 'escorts.0' }],
    ['yagosukeB', '一の手の供船', '九鬼の手の者（名は不明）', 120, 76, -84, 'oda', 'kuki', 0, { ships: 1, bind: 'escorts.1' }],
    ['umanojoA', '二の手の将船', '九鬼の将（名は不明）', 120, -40, 56, 'oda', 'kuki', 0, { ships: 1, bind: 'escorts.2' }],
    ['umanojoB', '二の手の供船', '九鬼の手の者（名は不明）', 120, -2, 98, 'oda', 'kuki', 0, { ships: 1, bind: 'escorts.3' }],
    ['umanojoC', '二の手の供船', '九鬼の手の者（名は不明）', 120, 36, 140, 'oda', 'kuki', 0, { ships: 1, bind: 'escorts.4' }],
    ['shirofune', '滝川の白船', '滝川一益の手の者（名は不明）', 100, 84, 46, 'oda', 'takigawa', 0, { ships: 1, bind: 'whiteShip' }],
  ], '九鬼御伝記の二手と、信長公記の滝川の白船一艘。九鬼の自船を含めた並びと兵数は推定。旗は九鬼の紋（11/4 p100：織田の代用をやめる）'),
  rosterPlan('川口へ寄せる船団', 1, { x: -220, z: 150 }, Math.PI * 3 / 4, [
    ['front', '先手の関船・小早', '毛利・村上の将（名は不明）', 1200, -130, 65, 'mori', 'mori', 0, { ships: 150, bind: 'far.0' }],
    ['west', '西から包む手', '毛利・村上の将（名は不明）', 1200, -226, 35, 'mori', 'mori', 0, { ships: 150, bind: 'far.6' }],
    ['south', '南から包む手', '毛利・村上の将（名は不明）', 1200, -70, 149, 'mori', 'mori', 0, { ships: 150, bind: 'far.27' }],
    ['supply', '兵糧船と後備え', '毛利方の将（名は不明）', 1200, -226, 149, 'mori', 'mori', 0, { ships: 150, bind: 'far.33' }],
  ], '信長公記巻十一の六百余艘。各手の船数・兵数・将・家紋は不明、毛利の旗で代表する'),
];
// 11/6 fixc0504（kaito 九1・九3・十1・十二1）：右上は目標①〜⑤を最初から全部並べ、済んだ物に印（hud_goals の札）。
//   両軍の今の兵の数の棒（armybar）を上に常に出す。敵の赤い▼は共通の enemyTriangleSigns（四十 m 内の敵みな）に任せる。
//   姉川・比叡山と同じ作り。戦が終われば外す。
function kzHud(rt) {
  const F = rt.flags, hud = rt.hud, hudProgress = hud.progress;
  hud.root.classList.add('kz-goals');
  hud.progress = function (battle) {
    const out = hudProgress.call(this, battle);
    if (battle === rt && this.prog && !rt.over) goalsTick(this.prog, rt);
    return out;
  };
  const st = document.createElement('style');
  st.textContent = `
html:root body #hud#hud#hud.kz-goals #armybar:not([hidden]) { display:grid !important; visibility:visible !important; opacity:1 !important; }
html:root body #hud#hud#hud.kz-goals #armybar .clock { visibility:hidden !important; }
html:root body:has(#intro:not([hidden]) > .card) #hud#hud#hud.kz-goals #armybar { visibility:hidden !important; }
html:root body #hud#hud#hud.kz-goals #h-prog#h-prog.goal-mode > :not(.pg-goals) { display:none !important; }
html:root body #hud#hud#hud.kz-goals #h-prog#h-prog.goal-mode > .pg-goals { display:block !important; }
html:root body #hud#hud#hud.kz-goals #h-prog#h-prog.goal-mode {
 left:auto !important; right:calc(12px + env(safe-area-inset-right, 0px)) !important; transform:none !important;
 width:auto !important; min-width:0 !important; max-width:min(390px, 44vw) !important; box-sizing:border-box;
 padding:8px 12px 9px 10px !important; background:rgba(14,12,10,.7) !important; border:none !important; border-radius:6px !important;
}
html:root body #hud#hud#hud.kz-goals #h-prog#h-prog.goal-mode .pg-goals li { white-space:normal !important; align-items:flex-start; color:#e6dfd2 !important; }
html:root body #hud#hud#hud.kz-goals #h-prog#h-prog.goal-mode .pg-goals li i { margin-top:3px; }
html:root body #hud#hud#hud#hud#hud.kz-goals #h-prog#h-prog#h-prog.goal-mode .pg-goals li span {
 color:inherit !important; background:none !important; flex:1; min-width:0;
 white-space:normal !important; overflow:visible !important; text-overflow:clip !important; overflow-wrap:anywhere;
}
html:root body #hud#hud#hud.kz-goals #h-prog#h-prog.goal-mode .pg-goals li.now { color:#fff !important; }
html:root body #hud#hud#hud.kz-goals #h-prog#h-prog.goal-mode .pg-goals li.done { color:#cfc9bc !important; }
html:root body #hud#hud#hud.kz-goals #h-prog#h-prog.goal-mode .pg-goals :is(h3 b, li em) { display:none !important; }
#hud.kz-goals #tugbar { display:none !important; }
@media (max-height:500px) {
 html:root body #hud#hud#hud#hud#hud.kz-goals #h-prog#h-prog#h-prog.goal-mode { padding:5px 8px !important; }
 html:root body #hud#hud#hud#hud#hud.kz-goals #h-prog#h-prog#h-prog.goal-mode .pg-goals li {
  font-size:max(13px,calc(13px * var(--text-scale,1))) !important; line-height:1.2 !important;
  gap:5px !important; padding:0 !important; margin:0 !important; white-space:normal !important;
 }
 /* 11/19 クラウド kaito2（見た目の見回り 874×402）：上の十三画素が今の行まで小さくし、ほかの戦の任務（約二十画素）より読みにくかった。今の行は十七画素 */
 html:root body #hud#hud#hud#hud#hud.kz-goals #h-prog#h-prog#h-prog.goal-mode .pg-goals li.now { font-size:max(17px,calc(17px * var(--text-scale,1))) !important; line-height:1.3 !important; }
 html:root body #hud.kz-goals #center-call {
  left:calc(8px + env(safe-area-inset-left, 0px)); right:auto; top:64px; width:28vw;
 }
 html:root body #hud.kz-goals #center-call .cc { font-size:16px; line-height:1.3; padding:3px 6px; max-width:100%; letter-spacing:0; }
 html:root body #hud.kz-goals #center-call .cc.blue { display:none !important; }
}
`;
  document.head.appendChild(st);
  F.foeSigns = {
    tick() {},
    remove() {
      hud.progress = hudProgress;
      hud.root.classList.remove('kz-goals');
      if (hud.prog) hud.prog.classList.remove('goal-mode');
      st.remove();
    },
  };
}
// 11/6 fixc0504（kaito 十一4・critic60「どれが大将船か分からない」）：毛利の大将船に、高い大将旗（一文字に三つ星）と
//   櫓を囲む白い陣幕を立てる。陣幕は当時の水軍の大将船の飾り（船戦の図屏風の幔幕）。形と布は一度だけ作って使い回す。
let BIG_MARK = null;
function bigShipMarks(m) {
  if (!BIG_MARK) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#e6e1d4'; g.fillRect(0, 0, 256, 64);
    for (let k = 0; k < 24; k++) { g.fillStyle = `rgba(90,80,60,${0.04 + (k % 4) * 0.02})`; g.fillRect((k * 53) % 256 - 8, (k * 29) % 64 - 6, 30, 14); }
    g.fillStyle = '#1d1a16';
    for (let i = 0; i < 2; i++) {   // 一文字に三つ星（毛利の紋）
      const x = 64 + i * 128;
      g.fillRect(x - 26, 12, 52, 7);
      for (const [dx, dy] of [[0, 30], [-15, 46], [15, 46]]) { g.beginPath(); g.arc(x + dx, dy, 7.5, 0, Math.PI * 2); g.fill(); }
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping;
    BIG_MARK = {
      maku: new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, side: THREE.DoubleSide }),
      flag: new THREE.MeshStandardMaterial({ map: flagTexture('mori'), roughness: 0.9, side: THREE.DoubleSide }),
      pole: new THREE.MeshStandardMaterial({ color: 0x3a2e22, roughness: 0.9 }),
      side: new THREE.PlaneGeometry(1, 0.95), poleG: new THREE.CylinderGeometry(0.06, 0.08, 8, 6), flagG: new THREE.PlaneGeometry(1.4, 3.6),
    };
  }
  const M = BIG_MARK, grp = new THREE.Group();
  const y = 1.3 + 0.5, hw = 1.7, hz = 2.6;
  for (const [x, z, ry, w] of [[0, hz, 0, hw * 2], [0, -hz, Math.PI, hw * 2], [hw, 0, Math.PI / 2, hz * 2], [-hw, 0, -Math.PI / 2, hz * 2]]) {
    const p = new THREE.Mesh(M.side, M.maku); p.scale.x = w; p.position.set(x, y, z); p.rotation.y = ry; grp.add(p);
  }
  const pole = new THREE.Mesh(M.poleG, M.pole); pole.position.set(0, 1.3 + 4, -3.2); grp.add(pole);
  const flag = new THREE.Mesh(M.flagG, M.flag); flag.position.set(0.72, 1.3 + 6.1, -3.2); flag.rotation.y = Math.PI / 2; grp.add(flag);
  grp.userData.bigMark = true;
  m.add(grp);
}
// 12/26 クラウド木津川口の持ち主：③の札「南と西の乗り口で毛利勢を討て」は携帯の右上で「南と／西の乗り口で…」と二行に割れ一行目が二字だった（09:36 の回の写真）。十字に縮め一行に収める
const KZ_STAGE_TEXT = ['西の大筒で迫る小早を撃て', '水桶を取り、甲板の火を消せ', '乗り口の毛利勢を討て',
  '西の大筒で大将船の横腹を撃て', '甲板を守り、西の大筒で兵糧船を止めよ'];
// 12/24 クラウド木津川口の持ち主：船倉の水夫（後詰）の組に noGuard・popOk を立てる口（battle.js updateReserves は spot の名・幅・間だけを渡すため）。?k1224kzg=0 で前
const K1224KZG = !/[?&]k1224kzg=0(&|$)/.test(globalThis.location?.search || '');
function kzgWrap(rt) {
  const A = rt?.army;
  if (!K1224KZG || !A || A._kzgWrap) return;
  const orig = A.addGroup;
  A.addGroup = function (o) { if (o && o.name === '船倉の水夫') o = { ...o, noGuard: true, popOk: true }; return orig.call(this, o); };
  A._kzgWrap = true;
}
const kizugawa = {
  // 11/19 cloud-05（歴史好きの見回り）：毛利水軍の将の乃美宗勝（1592年まで）・村上元吉（1600年まで）は第二次木津川口を生き延びる。刃で倒れず手傷で退く（army_combat の def.survives）
  survives: ['乃美宗勝', '村上元吉'],
  // 12/27 01:40 UTC クラウド 木津川口の一時間の持ち主（12/26 2250 の act bot：③で本人が命三割半を切った後も、舟の鉄砲の一発が当たり倒れた＝
  //   三割半の一息は舟の射手が『これから』本人を選ばないだけで、一息の前に放たれ飛んでいる弾や、隣の味方を狙った弾が本人の体に止まるのは素通り）：
  //   全戦共通の def.playerGunGap（樫井4・今福1.5・根来1.2）を二秒＝本人が弾を受けた直後の二秒に来た次の弾はかすり（三割）。撃つ数・狙い・強さは同じ。?k1227kzgg=0 で前
  playerGunGap: /[?&]k1227kzgg=0(&|$)/.test(globalThis.location?.search || '') ? 0 : 2,
  // 12/24 クラウド 木津川口の一時間の持ち主（12/24 19:18 の【未】①）：420秒の行き先の▼の名「甲板の乗り口」が右上の任務の札に重なり札の字が読めなかった。
  //   この戦は任務の札を独自の場所（kizugawa-deck の #battle-notices：右208px・上104px）へ移すため、共通の▼の札よけ（progBox）が当たりを外す。
  //   場所の▼に字を出さず形だけにする（金ヶ崎・大河内・箕作と同じ def.goalPinNoLabel。行き先は任務の札の一行が言う・CLAUDE.md の字を出さない決まり）。敵の隊と人の名はそのまま。?k1224kzp=0 で前
  goalPinNoLabel: !/[?&]k1224kzp=0(&|$)/.test(globalThis.location?.search || ''),
  // 12/24 クラウド 木津川口の一時間の持ち主（天王寺の関所 T=300 描かず：③の乗り口の段で本人の百m 内の味方0〜1・点50。一人ずつの消え方の写しで、
  //   全戦共通の後詰（battle.js updateReserves）が本人の三十二m 後ろ＝大船の外の海に十人を立て、五秒で溺れていた（海の上の後詰の足軽 x12,z−14 など）。
  //   この戦の後詰は船倉の口から甲板へ上がる水夫にする（人数・間合い・回数は共通のまま。狭い甲板に収まるよう幅四・間〇・九）。?k1224kzr=0 で前
  reserveSpot: (rt) => (/[?&]k1224kzr=0(&|$)/.test(globalThis.location?.search || '') ? null
    : (kzgWrap(rt), { x: -1, z: Math.abs(rt.player.u.pos.z - 3.6) < 4 ? -4 : 3.6, name: '船倉の水夫', bark: '船倉の水夫が槍を取って甲板へ上がってきた！', width: 4, spacing: 0.9,
      // 12/24 クラウド木津川口の持ち主：船倉の口から上がる者は目の前に出るのが筋。共通の「見える所に湧かせない」（battle.js guardSpawn）が持ち場を沖へ二十〜三十m ずらし、
      //   一コマ目に出る組頭の侍だけがその沖 (19,27) に立ち、次のコマに持ち場が戻って足軽九人は甲板に出ていた。ずらさない（noGuard）。
      //   その上で共通の「新手は後詰の群れから歩く」（spawn_hide.js）が出たコマの侍だけを沖の群れ (137〜142,6〜70) へ移し溺れさせていた（写しの JUMP 0→139）。これも外す（popOk）。?k1224kzg=0 で前
      //   共通の battle.js は変えず、この戦の兵の入れ物（army.addGroup）に一度だけ口を足し、組の名が「船倉の水夫」の時だけ二つを立てる
      noGuard: K1224KZG, popOk: K1224KZG })),
  // 12/24 01:30 UTC クラウド 木津川口の一時間の持ち主（描かずの写し：開戦三秒で共通の入れ物の本物（depth_real の『遠くの備』）が
  //   敵 (−145,31)・味方 (138,72) の海（地の高さ −3.1・足 −1.1）に十一人ずつ立ち、十五秒で二十二人が一人残らず溺れていた。この戦の海の上の軍勢は舟と大船の上の本物だけ）：
  //   入れ物から本物を立てない。?k1224kze=0 で前
  emptyReal: /[?&]k1224kze=0(&|$)/.test(globalThis.location?.search || '') ? undefined : false,
  resumeSteps: [[1, 'cannons'], [2, 'fires'], [3, 'board'], [4, 'decisive'], [5, 'retreat'], [6, 'supplyResume'], [7, 'moreResume'], [8, 'yoinResume']],
  // 11/29 07:45 クラウド 木津川口の持ち主（K582・K313）：続きの二段（535〜636秒）と余韻（636〜666秒）で落ちると、兵糧船の段の始めへ戻り
  //   荷船をもう一度撃たせていた（_crash_resume kizugawa 580・630）。続きの二段＝7・余韻＝8 として記録し、その始めから続ける。
  cpMore: true,   // 続きの二段の間も途中の保存を書く（battle_checkpoint.js）
  checkpointStep: (rt) => rt.flags?.kzYoin ? 8 : rt.flags?.k652m === 'on' ? 7 : undefined,   // 11/28 20:50 クラウド 木津川口の持ち主（K313・K582）：兵糧船の段（6）が無く、そこで落ちると⑤の始めへ八十秒戻った   // 戦の途中の保存（battle_checkpoint.js）：段の始まりを、段の関数を順に流して作り直す
  stackAllAttack: true,  // 11/18 よ：act bot 306秒 board (-4,-10) の鉄砲7人が attack のまま15組重なる★★。共通の渦の散らしを使う
  pauseRetry: true, // 深手で戻る所を選ぶ間は甲板の戦闘を止める。札の期限は共通側で進む。
  // 稲生の型。兵数と海戦の仕組みを保ち、任務と印だけをそろえる。
  // 11/4 jin（kaito 三3）：右上に番号つきの目標（stages.js の五段）を戦の間ずっと出す。一行の札（missionSingleLine）は
  //   jk の画面で隠れて何も出なかったので使わない。
  stageGoalsOnly: true,   // 段だけを目標に（「敵を何人討つ」で埋めない）
  quietArmyCalls: true,   // 11/18 クラウド K358（iMac 検品 kizugawa_3koma・454秒）：小早一艘の崩れで「総崩れ」「追撃」「回り込む」の字を出さない（甲板を守る戦で、組が減る負けかけの時にも浮いた）
  goalsAllRows: true,   // 目標の共通表示が一件になっても、五つを最初から並べる。
  // 1/02 15:50 UTC クラウド 木津川口の一時間の持ち主（checklist「逆寄せの間も右上の今の札が⑤のまま」・前の回の goals5 textOf／mono4 を閉じる、の二つは効かず）：
  //   罠（snap 描かず）で右上の今の行は goals5 の⑤の行を K1848 の二つ目の務め（futatsume）と fudaShime が言い換えた物で、行の字（textOf）を替えても
  //   その後で上書きされると分かった。逆寄せの間（舟が来ている時）だけ、共通の「今はこの一行だけ」の口（hud_goals.js goalsHeadOnly・本能寺の前夜と同じ）で
  //   帯の一行（missionHeading＝「取って返す村上の小早を討て」）を番号なしで今の行に出す。段・済の印・ピン・兵は触らない。?k0102kzgh=0 で前
  goalsHeadOnly: (rt) => K0102KZGH && kzGyakuOn(rt),
  // 11/6 fixc0504（kaito 九1・十1）：五つを最初から全部並べ、済んだ物に印。段（kzStage）は戻らないので印も戻らない。
  goals5: (rt) => [0, 1, 2, 3, 4].map((k) => ({
    kind: 'stage', k, text: KZ_STAGE_TEXT[k].replace(/撃て$/, '撃つ').replace(/消せ$/, '消す').replace(/討て$/, '討つ').replace(/退かせよ$/, '退かせる').replace(/止めよ$/, '止める'),
    // 11/6 fixc0823：行き先の名は▼の立つ場所の名（④は西の大筒・⑤は守る乗り口。甲板の上に「木津浦 10m」と出ていた）
    // 共通の行き先表示にも、今ピンが立つ物の名を渡す。目標の本文は替えない。
    get noun() {
      if (k === 0 && rt?.flags.step === 0 && rt.flags.kzOpen?.bowAsked && !rt.flags.kzOpen.atBow && !rt.flags.kzOpen.done) return '舳先';
      return k === 1 ? (rt?.flags.water ? '甲板の火' : '水桶') : k === 4 ?
        (rt?.flags && kzSupplyGuns(rt.flags) ? '西の大筒' : '甲板の乗り口') :
        k === 2 ? '南と西の乗り口' : '西の大筒';
    },
    check: (rt) => !!rt.tracker?.main || (k < 4 ? (rt.flags.kzStage || 0) > k : false),
    count: () => null, sec: 900,
  })),
  hideMissionDots: true,
  noFlankCry: true,   // 11/6 fixc0823：陸の「横槍じゃ！」を船の上で叫ばせない
  enemyTriangleSigns: true,
  spearRingDepth: true,   // 11/19 06:55 クラウド持ち主（⑥写真 580秒 874×402・東の通路）：槍の届く相手の赤い輪が本人の体を透けて腰の高さに浮いて見えた→体と板壁の後ろの輪は隠す（根白坂と同じ）
  keepBattleSigns: true,   // 行き先の案内中も、乗り口と舟の敵の赤い▼を消さない。
  // 11/19 クラウド持ち主（⑥写真 120秒 874×402 の悪い所②）：沖の小早ごとに乗り手の▼が九つ並び、海の上が印でうるさかった。
  //   本人から十二m より遠い舟の上の敵は、舟一艘に▼一つ（先頭の乗り手）だけにする。甲板へ渡った者・渡る途中の者は今までどおり一人ずつ
  enemySignVisible: (rt, u) => {
    // 11/19 06:40 クラウド持ち主（⑥写真 580秒 874×402：甲板の敵一人の頭上に、任務の白縁の▼と赤い▼が縦に二つ重なった）：任務の印の相手には赤い▼を出さない（一コマに一度だけ調べる）
    const F = rt.flags;
    if (F.kzMarkT !== rt.t) { F.kzMarkT = rt.t; F.kzMarkU = markedEnemy(rt); }
    if (u === F.kzMarkU) return false;
    const b = u.shipBoat;
    if (!b || u.shipTransit?.active) return true;
    const me = rt.player.u;
    if ((u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2 < 144) return true;
    if (b.triT !== rt.t) {
      b.triT = rt.t;
      b.triU = b.group?.units.find((o) => o.alive && !o.gone && !o.dying && !o.woundOut && o.shipBoat === b && !o.shipTransit?.active && !o.noTarget) || null;
    }
    return b.triU === u;
  },
  // 11/4 jin（kaito BH6・AV15）：行き先は頭上の金の▼一つだけ。▼の上に字を添えず、旗・輪のピンを重ねない。
  goalSignOnly: true, goalSignNoLabel: true,
  goalSignDistanceAlways: true, // 大筒や水桶へ近づいても、場所の名と距離を残す。
  goalSignTriangle: true, // 行き先は画面の内外とも下向きの▼。共通の矢印へ戻さない。
  singleDestinationArrow: true, // 11/4 p100：行き先の印一つに、足元からの道の矢印を重ねない（⑧・AJ）。
  nearbyAllySignLimit: 0,
  noDodgeCard: true,
  noPlayerFoot: true,
  quietMiss: true,
  missionPinCaption: '',
  missionDetail: () => '',
  missionStatus: () => '',
  bannerAllowed: (rt) => rt.over || !!rt.flags.ending,
  // 11/8 critic60（kaito 11/7「船が動いていない」）：自船の上の視点を、うねりに合わせてゆっくり傾け・上下させる（床と当たりは動かさない）
  camSway(rt, cam) {
    if (S.reduceMotion) return;
    const t = rt.t;
    cam.rotateZ(0.016 * Math.sin(t * 0.62) + 0.006 * Math.sin(t * 1.37 + 1.1));
    cam.rotateX(0.006 * Math.sin(t * 0.81 + 0.4));
  },
  missions: ['西の船べりの大筒へ走れ', '西の大筒で迫る敵船を撃て', '甲板の乗り口を守れ', '船べりの水桶を取れ', '甲板の火を消せ', '甲板に上がった毛利勢を討て', '西の大筒で大将船を撃て', '西の大筒で迫る敵船を狙え'],
  missionOf(rt) {
    const F = rt.flags;
    if (F.ending || rt.over || F.kzYoin) return 2;
    if (F.step === 2) return F.doused >= 3 ? 2 : F.water ? 4 : 3;
    const enemy = nearestDeckObjective(rt);
    const distance = enemy ? Math.hypot(enemy.pos.x - rt.player.u.pos.x, enemy.pos.z - rt.player.u.pos.z) : Infinity;
    if (enemy && (F.step === 3 || F.step === 5 || F.bigSunk || distance < (F.step === 4 ? 4.5 : 8) || F.kukiDanger)) return 5;
    if (F.kukiDanger || F.step === 3 || F.step === 5 || F.bigSunk && F.step !== 6) return 2;
    const c = F.cannonPost || F.guns?.[1];
    if (!c) return 0;
    if (rt.t < c.cd) return 2;
    if (deckRouteDistance(rt.player.u, c.post) > 2.6) return 0;
    const boat = cannonTarget(F, c);
    if (!boat || !cannonFacing(boat, c) || Math.hypot(boat.x - c.x, boat.z - c.z) > KZ_RANGE) return 7;
    return F.step === 4 ? 6 : 1;
  },
  // 11/4 p100：「ここを守れ」「敵船を待て」は何をするか分からない（AR1・BA3）。守る物と場所の名で言う。
  // 11/4 jin（kaito AW3）：目標は史実の段ごとに一つの言い方で固定する。玉込め・近い敵・水桶の有無で書き換えない。
  //   ①寄る小早を大筒で撃つ ②焙烙の火を消す ③乗り移る毛利勢を討つ ④引き付けた大将船を撃つ ⑤残る敵を討ち退かせる
  missionHeading(rt) {
    const F = rt.flags;
    // 終了は勝ち負けの両方から来る。敗北や兵糧船の通過を封鎖成功と伝えない。
    if (F.ending || rt.over) return rt.tracker.main ? '九鬼の船を守り通した' : '船の持ち場を退く';
    const lv = F.step >= 5 || F.bigSunk ? 4 : F.step === 4 ? 3 : F.step === 3 ? 2 : F.step === 2 ? 1 : 0;
    F.kzStage = Math.max(F.kzStage || 0, lv);   // 段は戻さない
    if (kzGyakuOn(rt)) return '⑤取って返す村上の小早を討て';   // K0102KZGF
    // 11/5：右上の一行に段の番号（①〜⑤）を頭に付ける。共通の札は missionHeading のある戦に番号を付けないので、ここで付ける（kaito 三3）。
    return '①②③④⑤'[F.kzStage] + KZ_STAGE_TEXT[F.kzStage];
  },
  // 主の実名は伝わらない。大将船の既存の乗員を使い、兵は増やさない。
  commanderSignTarget(rt) {
    const F = rt.flags, u = F.bigCommander;
    return F.step === 4 && !F.bigSunk && !F.ending && !rt.over && u?.alive &&
      !u.gone && !u.dying && !u.fleeing && !u.woundOut ? u : null;
  },
  commanderTarget(rt) { return this.missionOf(rt) === 6 ? this.commanderSignTarget(rt) : null; },
  namedGuideTarget(rt) { return this.commanderSignTarget(rt); },
  missionSignTarget(rt) { return this.missionOf(rt) === 5 ? nearestDeckObjective(rt) : null; },
  missionPin(rt) {
    const F = rt.flags;
    if (F.ending || rt.over || !rt.player.u.alive) return null;
    const stage = this.missionOf(rt), me = rt.player.u;
    const q = F.deckPin || (F.deckPin = { x: 0, y: DECK.y, z: 0 });
    q.unit = null; q.label = ''; q.enemy = false; q.waiting = false; q.defend = false; q.arrived = false;
    q.route = false; q.fire = false; q.marker = null; q.always = true; q.silent = true;
    q.arrow = false; q.approach = false; q.r = 2; q.hide = 0; q.y = DECK.y;
    let goal = null;
    // 11/4 jin（kaito AW3・BK4）：行き先は段ごとに固定する。近い敵・九鬼の危うさで▼を動かさない（敵は頭上の赤い▼で示す）。
    //   ①④ 西の大筒 ②水桶→火（一つずつ） ③⑤ 南の乗り口
    if (kzGyakuOn(rt)) {   // K0102KZGF：逆寄せの間は取って返した小早の乗り手へ（甲板に上がる前は乗り口で待つ）
      const b = F.kzGy.boat, p = kzGyakuPin(rt, b);
      let foe = null;
      for (const v of b.group?.units || []) if (v.pos === p) { foe = v; break; }
      if (foe && Math.abs(foe.pos.y - DECK.y) <= 0.5) { goal = foe.pos; q.unit = foe; q.enemy = true; q.approach = true; q.r = q.hide = .2; q.label = '取って返した小早'; }
      else if (b.landing) { goal = b.landing; q.label = '甲板の乗り口'; q.defend = q.waiting = true; q.r = 2.6; }
      if (goal) {
        const way = me.pos.y > DECK.y + .5 ? goal : deckWay(me, goal);
        q.route = Math.hypot(way.x - goal.x, way.z - goal.z) > .1;
        q.x = way.x; q.z = way.z;
        if (q.route) { q.unit = null; q.enemy = false; q.waiting = q.defend = false; q.r = .5; }
        q.arrived = !q.route && Math.abs(me.pos.y - DECK.y) <= 0.5 && Math.hypot(me.pos.x - goal.x, me.pos.z - goal.z) <= q.r;
        return q;
      }
    }
    const lv = F.kzStage ?? 0;
    const extra = KZ_OPEN.botGoal(rt) || KZ_HYORO.pin(rt);   // 開幕の舳先・兵糧船の段の大筒
    if (extra) {
      goal = extra;
      q.label = F.step === 0 && F.kzOpen?.bowAsked && !F.kzOpen.atBow ? '舳先' : '西の大筒';
      q.r = 2.6; // 開幕の到着判定と大筒の操作範囲にそろえる。
    }
    else if (lv === 1 && F.step === 2) {
      // 屋形を回る途中で、近くなった別の火や水桶へ行き先を替えない。
      const pattern = F.water ? /^f[0-2]$/ : /^water[0-3]$/;
      const pinned = rt.interacts.find((it) => it.id === F.firePinId && pattern.test(it.id) && it.r > 0);
      let distance = Infinity;
      for (const it of rt.interacts) {
        if (pinned ? it !== pinned : !pattern.test(it.id) || it.r <= 0) continue;
        const d = deckRouteDistance(me, it.pos);
        if (d < distance) { distance = d; goal = it.pos; q.r = it.r; F.firePinId = it.id; }
      }
      q.label = F.water ? '甲板の火' : '水桶';
    } else if (lv === 2 || lv === 4) {
      goal = F.guardPost; q.label = '甲板の乗り口'; q.defend = q.waiting = true;
    } else {
      goal = (F.cannonPost || F.guns?.[1])?.post; q.label = '西の大筒'; q.r = 2.6;
    }
    if (goal) {
      // ▼は行き先の真上に据えたまま（屋形を回る中継ぎの点へ動かさない）
      q.x = goal.x; q.z = goal.z;
      // 屋形の上や壁の向こうを、甲板の持ち場への到着にしない。
      q.arrived = Math.abs(me.pos.y - DECK.y) <= 0.5 && deckRouteDistance(me, goal) <= q.r;
      return q;
    }
    if (stage === 3 || stage === 4) {
      let distance = Infinity;
      for (const it of rt.interacts) {
        if (!(stage === 3 ? /^water[0-3]$/.test(it.id) : /^f[0-2]$/.test(it.id)) || it.r <= 0) continue;
        const d = deckRouteDistance(me, it.pos);
        if (d < distance) { distance = d; goal = it.pos; q.r = it.r; }
      }
    } else if (stage === 5) {
      const enemy = nearestDeckObjective(rt);
      if (!enemy) return null;
      goal = enemy.pos; q.unit = enemy; q.enemy = true; q.approach = true; q.r = q.hide = .2;
      q.y = enemy.pos.y;
    } else if (stage === 2 && (F.kukiDanger || F.step === 3 || F.step === 5 || F.bigSunk)) {
      goal = F.kukiDanger ? F.roofDanger ? F.roofPost : F.kukiU.pos : F.guardPost;
      q.defend = q.waiting = true;
    } else {
      goal = (F.cannonPost || F.guns?.[1])?.post;
      q.r = 2.6; q.waiting = stage !== 0; q.defend = stage === 2;
    }
    if (!goal) return null;
    const way = me.pos.y > DECK.y + .5 ? goal : deckWay(me, goal);
    q.route = Math.hypot(way.x - goal.x, way.z - goal.z) > .1;
    q.x = way.x; q.z = way.z;
    if (q.route) { q.unit = null; q.enemy = false; q.waiting = q.defend = false; q.r = .5; q.y = DECK.y; }
    q.arrived = Math.abs(me.pos.y - q.y) <= 0.5 && Math.hypot(me.pos.x - goal.x, me.pos.z - goal.z) <= q.r && !q.route;
    return q;
  },
  // 「敵を退け」を自軍の撤退命令と取り違えない。海戦固有の声と合図は保つ。
  armySignals: false,
  arrivalLabel: '持ち場に着いた',
  // 敵船の射程と、甲板を歩く距離を同じ数字だけで並べない。
  distanceText: () => '',
  // 守備への切り替えを携帯にもすぐ示す。共通の十秒の表示待ちを使わない。
  immediateTaskChanges: true,
  // 船を守る任務を、近い一人の討取り札で上書きしない。
  keepTaskLabel: true,
  // 船には退避用の旗はない。画面外でも歩数で下知を消さず、甲板の印へ案内する。
  hideGuideSteps: true,
  keepDestinationTask: true,
  namedGuideMarkers: true,
  edgeDestinationLabel(rt) {
    const id = rt.missionGuide?.marker?.id || '';
    return /^g[0-2]$/.test(id) ? '大筒へ' : id === 'kuki' ? '守りへ' : id === 'guard' ? '乗り口へ' : '印へ';
  },
  travelGuideLabel(rt) {
    const id = rt.missionGuide?.marker?.id || '';
    return /^g[0-2]$/.test(id) ? '大筒へ進め' : id === 'guard' ? '乗り口を守れ' :
      /^water/.test(id) ? '水桶を取れ' : /^f[0-2]$/.test(id) ? '火を消せ' : '甲板の印へ';
  },
  // 近い味方への一般的な救援札で、屋形へ戻る下知を消さない。
  keepRescueTaskLabel: true,
  // 一般の味方の盾と輪で持ち場の下知を隠さない。屋形の救援時だけ示す。
  guardGuideAllowed(rt) {
    const F = rt.flags;
    return !!F.kukiDanger && F.step !== 2 && F.step !== 5 && !F.bigSunk;
  },
  compactGuardGuide: true,
  // 止血後も残る手足の傷だけで、船を守る下知を退避へ替え続けない。
  // 出血・瀕死・包囲の退避と手当ては共通の判定を残す。
  retreatForLimbWounds: false,
  woundEffectMin: 0.05,
  // K1227KZFW：血を流していても、命三割以上なら②の甲板の火へ水を掛けられる（退く先の無い船の上で札を消さない）
  fireWorkAllowed: (rt, it) => K1227KZFW && /^f[0-2]$/.test(it.id) && rt.flags.step === 2 && rt.player.u.alive && rt.player.u.hp >= rt.player.u.maxHp * 0.3,
  fireRescueAllowed: (rt, it) => K1227KZFW && /^f[0-2]$/.test(it.id) && rt.flags.step === 2 && rt.player.u.alive && rt.player.u.hp >= rt.player.u.maxHp * 0.3,
  // 狭い甲板では任務と直近の声を優先し、三枚目の下知を重ねない。
  noticeLimit: 2,
  // 狭い甲板では回避先を小さな隅で示し、迫る敵と通り道を隠さない。
  compactFieldGuides: true,
  // 逃げ先は実物の旗と区別し、甲板の小さなひし形で示す。
  compactDodgeGuide: true,
  // この船だけ、回避先を旗竿のない小さなひし形にする。
  dodgeDiamondSign: true,
  // 振り向く手の絵を居座らせず、甲板と迫る敵を空ける。
  dodgeTurnDuration: 3,
  // 砲撃の回避説明で船団と戦の時計を止めない。見回しの練習は稽古場へ任せる。
  pauseTurnPractice: false,
  dodgeAvoidNotices: true,
  // 横持ちの出血札と、歩く側の手当て釦に間を空ける。
  treatmentControlLift: 40,
  // 手当て先の言葉と印を合わせる。大きな旗で大筒と敵を隠さない。
  treatmentDestinationCross: true,
  treatmentApproachLabel: '十字の印へ下がる',
  // 移動だけでは止血しない。十字まで退く案内と、その後の長押しを分ける。
  treatmentMoveCaption: '傷を縛る。十字へ下がれ',
  treatmentGuideLabel(rt, cue) {
    const p = rt.player;
    // 自分の止血と九鬼の救援を一枚へ混ぜない。止血後は元の守備の任務へ戻る。
    return p.treatmentReady ? p.treating ? '手当てを押し続けよ' : '「手当て」を三秒長押し' :
      !cue?.valid ? '傷を縛るため、味方の後ろへ' :
      Math.hypot(cue.x - p.u.pos.x, cue.z - p.u.pos.z) >= cue.radius ? '十字へ下がり、傷を縛れ' :
      p.treatmentNext > rt.t ? 'ここで構え、少し待て' : '足を止め、支度を待て';
  },
  compactCombatGuides: true,
  // 接近した視点でも、移動先の大きな楕円を足元の小さな印に置き換える。
  groundCombatMarkers: true,
  softGuideRings: true,
  // 近い持ち場と回避先は細い小印にそろえ、船板を白黒の縁で覆わない。
  compactGroundGoalRing: true,
  subtleGroundGuides: true,
  // 近い甲板を光の帯や太い囲みで覆わず、槍先と相手の姿を見せる。
  hideWeaponTrail: true,
  subtleTargetFrames: true,
  // 骨の描画更新と現在地を混ぜて、海や空の甲板を囲まない。
  positionPersonGuide: true,
  bodyHeightGuides: true,
  // 描画側が読む指定で、相手を太い箱ではなく細い四隅で示す。
  cornerEnemyGuide: true,
  sightBlocked(rt, from, to, ay, by) {
    return cabinSightBlocked(from, to, ay, by);
  },
  // 低い小舟や屋形の上の兵へ、同じ床を歩く接近案内を出さない。
  meleeThreatHeight: 0.9,
  meleeGuide(rt, enemy) {
    return this.enemyGuideAllowed(rt, enemy);
  },
  enemyGuideAllowed(rt, enemy) {
    return !!enemy && deckEnemy(enemy) &&
      Math.abs(enemy.pos.y - rt.player.u.pos.y) < 0.9 &&
      !cabinDeckBlocked(rt.player.u.pos, enemy.pos);
  },
  // 待機範囲を甲板いっぱいに描かず、持ち場の小さな印で示す。
  compactHoldGuide: true,
  // 持ち場へ着いたら進む矢印を畳み、敵船を待つ札と小さな足元印を残す。
  hideArrivedDestination: true,
  // 大筒の待機範囲も、近景で甲板を横切る輪は省き、任務札と道筋で案内する。
  compactDestinationArea: true,
  // 強調した退避先も足元の小さな輪にそろえる。到着の判定は変えない。
  smallTaskAreas: true,
  smallRetreatAreas: true,
  taskAreaFootRing: true,
  compactGuardArea: true,
  compactRetreatArea: true,
  compactRetreatSign: true,
  // 甲板を横切る点線の列は、足元の短い矢印一本へまとめる。
  singleRetreatArrow: true,
  compactFloorGuides: true,
  // 退く時の旗印も小さくし、目の前の兵と甲板を空ける。
  compactDestinationSign: true,
  // 待つ持ち場も縮め、頭上の旗と結ぶ線を足元の小印へまとめる。
  groundFlagGuides: true,
  footFlagGuides: true,
  goalFlagScale: 0.4,
  // 自分の姿は見えている。足元の太い白黒の輪で船板を覆わない。
  hidePlayerSign: true,
  // 見回しの案内が別に描く本人の縦枠も抑え、具足と足元を見せる。
  playerFootSignOnly: true,
  // 通常は人の姿と頭上の印で見分ける。白い人型は見やすさを強めた設定だけに残す。
  teamSignsOnly: true,
  // 姿勢に追従しない人型を本人へ重ねず、実際の具足を見せる。
  noUnitContrast: true,
  compactIntro: true,
  // 構え・回避の練習中も、守る場所と九鬼嘉隆の危険を読めるようにする。
  keepCombatTask: true,
  // 接敵しても「刀の印へ」だけに替えず、乗り口や屋形を守る下知を残す。
  keepCombatTaskHeading: true,
  keepTaskWithGuard: true,
  keepTaskWithDodge: true,
  // 携帯でも行き先と退く理由を残し、「ここ」「この中」だけにしない。
  keepOpeningTaskLabel: true,
  keepRetreatReason: true,
  keepWoundRetreatReason: true,
  // 指の向きだけの札で、負傷の理由と十字の行き先を消さない。
  keepRetreatGestureReason: true,
  // 敵船を待つ時も、実物にない旗をなぞる案内へ替えない。
  keepWaitFacingLabel: true,
  meleeControlGuide: true,
  meleeTurnText: '敵へ槍を向けよう',
  meleeApproachText(rt) { return this.meleeApproachLabel(rt); },
  meleeApproachLabel(rt) {
    if (rt.flags.roofDanger) return '近い敵を退け、屋形を守れ';
    if (rt.flags.kukiDanger) return '近い敵を退け、九鬼嘉隆を守れ';
    const enemy = rt.hud.approachGuideEnemy;
    if (!enemy || !deckEnemy(enemy)) return '乗り口で、上がる敵を防げ';
    return enemy.pos.z >= 9 ? '南の乗り口の敵へ進め' :
      enemy.pos.z >= 2 ? '屋形の前の敵へ進め' :
      enemy.pos.x <= -2 ? '西の船べりの敵へ進め' : '近い敵へ進み、槍で防げ';
  },
  guardStartText: '「構え」を長押し',
  guardWaitText: '敵へ槍を向けて防げ',
  // 横持ちの回避釦で、語尾一字だけを次の行へ送らない。
  dodgeActionText: 'ここを長押し',
  guardLabel: (rt, u) => rt.flags.kukiDanger || u && u === rt.flags.kukiU ? rescueTask(rt) : '近い味方を守れ',
  openingMoveLabel: '西の大筒へ。上へなぞる',
  introText: '毛利の船団が、本願寺へ兵糧を運んで来る。九鬼の船を守り、西の大筒につけ。',   // 11/17 クラウド k365-26：なぜ・誰の船かを足す
  // 横持ちでは待つ理由と、撃てる時の操作を短い一文で示す。
  // 横持ちの短い札でも「待て」の一字だけを次の行へ送らない。
  taskText(_rt, text) {
    return text
      .replace(/^西の大筒で寄る船を狙え$/, '西の大筒で寄る船を狙え')
      .replace(/^西の大筒で、近寄る船を狙え$/, '西の大筒で近寄る敵船を狙え')
      .replace(/^西の大筒で、船の横腹を狙え$/, '西の大筒で横腹を狙え')
      .replace(/^西の大筒で敵船を迎えよ$/, '西の大筒へ進め')
      .replace(/^西の大筒で(?:大船の横腹|迫る敵船)を撃て$/, '西の大筒で「大筒を撃つ」を長押し')
      .replace(/^西の大筒で敵船の横腹を撃て$/, '西の大筒で敵船の横腹を撃て')
      .replace(/^玉込め中。西の船べりを見張れ$/, '玉込め中。西の船べりを見張れ')
      .replace(/^目の前の敵に向き、構えて防げ$/, '敵に向き、構えよ')
      .replace(/^敵の法螺貝と退き太鼓。甲板を守り、残る敵を押し返せ$/, '甲板に残る敵を退けよ')
      .replace(/^甲板を守り、退く(?:敵)?船を見張れ$/, '甲板を守り、退く敵船を見張れ');
  },
  // 見張る下知は見出しにある。補足には砲手の残り時間だけを置く。
  taskDetail(_rt, title, progress) {
    return /^玉込め中。/.test(title) ?
      progress.replace(/^玉込めあと(\d+)秒。西の船べりを見張れ$/, '大筒衆の玉込め あと$1秒') : progress;
  },
  // ひし形の意味を、回避する理由と一緒に示す。画面外の方向は保つ。
  dodgeLabel(_rt, direction, rain) {
    return direction ? direction.replace('の印へ', 'へよけよう') : rain ? '矢をよけよう' : '横へよけよう';
  },
  // 甲板に旗で囲った避難所はない。既存の回避先を指す言葉にそろえる。
  dodgeGuideLabel(_rt, arrived, rain) {
    return rain ? arrived ? 'ここで身を伏せよ' : '矢が来る。身を伏せよ' :
      arrived ? 'ここで敵を防げ' : '敵から離れよ';
  },
  // 矢の回避札も、描かない輪ではなく甲板の印へ案内する。
  rainDodgeGuideLabel(rt, arrived) { return this.dodgeGuideLabel(rt, arrived, true); },
  dodgeMoveLabel(_rt, direction, rain) {
    return `${rain ? '矢をよける。' : '敵から離れる。'}${S.touchSwap ? '右' : '左'}側を${direction}へなぞる`;
  },
  dodgeTurnLabel(_rt, right, touch) {
    const reason = _rt.army.rainEscape ? '矢が来る。' : '横へよける。';
    return touch ? `${reason}${S.touchSwap ? '左' : '右'}側を${right ? '右' : '左'}へなぞる` :
      `${reason}手元の操作器を${right ? '右' : '左'}へ動かす`;
  },
  // 回避も退避も、屋形の中や船べりの外へ案内しない。
  dodgePointAllowed(rt, point) {
    return this.retreatPointAllowed(rt, point);
  },
  // 負傷時の退避は回避とは別の案内。陸戦の「旗の囲み」を探させない。
  retreatGuideLabel(rt, arrived) {
    const cue = rt.hud.retreatGuide, p = rt.player, u = p.u;
    // 安全な手当て先がまだなくても、出血による退避の目的は消さない。
    if (u.wounds?.bleed > 0.0001 || cue?.active && cue.treatment) return this.treatmentGuideLabel(rt, cue);
    if (arrived) return 'ここで敵へ向き、構えよ';
    // 九鬼の危険を退避の理由にすると、救援の印と取り違える。
    const reason = u.hp < u.maxHp * 0.3 ? '深手だ。' : u.mobbed ? '囲まれる。' :
      p.sta < 20 ? '息切れだ。' : '敵が近い。';
    return reason + (cue?.valid ? '矢印へ下がれ' : '味方の後ろへ下がれ');
  },
  retreatPointAllowed(rt, point) {
    // 船べりの外の海底や屋形の壁の中を、安全な退き先に選ばない。
    if (point.x < DECK.x0 + 0.7 || point.x > DECK.x1 - 0.7 ||
        point.z < DECK.z0 + 0.7 || point.z > DECK.z1 - 0.7) return false;
    if (rt.player.u.pos.y > DECK.y + 0.5) return true;
    return point.x < CABIN.x0 - 0.4 || point.x > CABIN.x1 + 0.4 ||
      point.z < CABIN.z0 - 0.4 || point.z > CABIN.z1 + 0.4;
  },
  // 12/28 12:15 UTC K1228KZRC（act bot --mobile 1201：⑥の 573〜601秒、退く本人が艫の東の隅 (4,-12) で二十八秒一歩も動けず、
  //   舟の毛利勢に囲まれて倒れた＝共通の退き（playbot survive）の退き先が「敵から離れる向き」だけで甲板の外〔z<-13・x>5.5〕に落ち、
  //   十六方向の一歩が全部船べりで塞がった）：退き先が船べりの外・屋形の中なら、甲板の内で、隅から艫の横切り（x）か舷の通路（z）へ
  //   寄った所のうち、近い敵から一番遠い所へ替える（bot の退きだけ・兵・強さ・描く物は同じ）。?k1228kzrc=0 で前
  botRetreatWay(rt, back) {
    if (!K1228KZRC) return back;
    const u = rt.player?.u;
    if (!u || u.pos.y < DECK.y - 0.5 || kizugawa.retreatPointAllowed(rt, back)) return back;
    const W = KZ_RC_WAY;
    const cx = (v) => Math.max(DECK.x0 + 1.2, Math.min(DECK.x1 - 1.2, v)), cz = (v) => Math.max(DECK.z0 + 1.2, Math.min(DECK.z1 - 1.2, v));
    W[0].x = cx(back.x); W[0].z = cz(back.z);
    W[1].x = cx(u.pos.x - Math.sign(u.pos.x || 1) * 6); W[1].z = cz(u.pos.z);
    W[2].x = cx(u.pos.x); W[2].z = cz(u.pos.z - Math.sign(u.pos.z || 1) * 6);
    let best = back, bs = -Infinity;
    for (const w of W) {
      if (!kizugawa.retreatPointAllowed(rt, w) || Math.hypot(w.x - u.pos.x, w.z - u.pos.z) < 1) continue;
      // 12/28 13:35 UTC 同じ持ち主（act bot 1327 の 257〜293秒 ③：屋形の西 (-3,7) から横切りの先 (3,7) を選び、屋形の壁に当たって三十六秒止まり倒れた）：
      //   本人から退き先までの直線が屋形を横切る所は選ばない（?k1228kzrl=0 で前）
      if (K1228KZRL) { let thru = false; for (let j = 1; j < 8 && !thru; j++) { KZ_RC_P.x = u.pos.x + (w.x - u.pos.x) * j / 8; KZ_RC_P.z = u.pos.z + (w.z - u.pos.z) * j / 8; if (!kizugawa.retreatPointAllowed(rt, KZ_RC_P)) thru = true; } if (thru) continue; }
      let m = 12;
      for (const o of rt.army.units) {
        if (o.team === u.team || !o.alive || o.gone || o.downed || o.fleeing || o.group?.routed || o.isStruct || Math.abs(o.pos.y - u.pos.y) > 1.8) continue;
        if (Math.abs(o.pos.x - u.pos.x) > 10 || Math.abs(o.pos.z - u.pos.z) > 10) continue;
        m = Math.min(m, Math.hypot(o.pos.x - w.x, o.pos.z - w.z));
      }
      if (m > bs) { bs = m; best = w; }
    }
    return best;
  },
  headBlocked: boardingThreat,
  jinkei: JIN,
  battleVoices: { lines: { ally: {
    // 敵の一手が退いても、海へ追わせず自船の守りを続ける。
    rout: ['毛利の一手が退く！　船べりを守れ！', '敵の一手を退けた！　次の小舟に備えよ！'],
    regroup: ['敵が下がった。船べりで構え、次の寄せに備えよ！'],
    reload: ['敵の鉄砲衆は玉込め中じゃ！　船べりの陰で構え直せ！'],
  }, enemy: {
    // 通常の声は接舷前にも出る。鉤縄の知らせは、実際に接舷した時の物見に任せる。
    ambient: ['櫂をそろえよ。船べりへ寄せるぞ', '毛利の旗を見失うな', '大船の筒先に気を付けよ'],
    nanori: ['毛利の水軍ぞ！', '兵糧の道を開け！'],
  } } },
  noHorse: true,   // 海上の戦。騎馬の組も徒の槍に替え、乗馬の検査から外す
  // 飾りの伝令は軍の乗馬禁止を通らない。陸路のない船には置かない。
  noCouriers: true,
  noControlsHelp: true, // 操作の字（なぞって動く・つく）は出さない（操作は尾張の戦で覚える。kaito 10/20）
  // 通路の幅いっぱいに笠が迫る前に、視点へ入る味方を既存の全身回避へ渡す。
  nearAllyFadeRadius: 2,
  nearAllySolidBody: true,
  // 味方が自分を隠す時も全身を一緒に避け、顔や首布だけを宙へ残さない。
  nearAllyWholeOcclusion: true,
  // 笠だけ透かして首布を浮かせず、視点へ入る時は既存の全身回避へ任せる。
  nearHatFadeRadius: 0,
  nearFlagFadeRadius: 4.5,
  // 11/6 fixc0504（kaito 八1・九6・critic60「空と海に網戸のような点々の壁」）：視線をふさぐ近い旗は網目に透かさず、描く間だけ丸ごと避ける
  nearFlagWholeOcclusion: true,
  // 肩のすぐ後ろから入る槍と隊旗の竿も、既存の描画時の処理で避ける。
  nearLongWeaponRadius: 4.5,
  nearSpearFade: true,
  prelude: false,   // 船団は既に包囲へ寄せている。陸戦の開戦待ちを重ねない。
  softOpen: 90,   // 最初の乗り込みは傷を半分にし、大筒と構えを覚える間を残す。
  // 狭い甲板で重なる槍に、構え直して退く間を作る。矢玉・火傷と難しい戦は従来どおり。
  meleeGrace: { rate: 0.025, burst: 0.08, interval: 4 },
  // 肩越しの視点が甲板の外へ出て、楯板越しに自分を透かさないようにする。
  // 上甲板と一人称の視点には手を加えない。床や兵の位置は動かさない。
  clampCamera(rt, pos) {
    if (rt.player.fpK >= 0.5 || rt.player.u.pos.y > DECK.y + 0.5) return;
    const up = rt.player.u.pos;
    // 11/18 ウ四・難（連絡帳 cam_audit 木津川口 93・268秒「本人が画面の外」）：舷を背にして内を向くと、視点が舷の内で止まり本人の真上（〇・一m）から見下ろした。
    //   楯板（一・二五m）より十分高い視点（甲板から二・四m 上）は、本人の後ろ一・六m を保つ分だけ舷の外（一m まで）へ出してよい。楯板の上から肩越しに見る。
    const out = pos.y >= DECK.y + 2.4 ? 1.4 : 0;   // 舷の内の止め（〇・四）から外へ出してよい幅
    pos.x = Math.max(Math.min(DECK.x0 + 0.4, Math.max(DECK.x0 + 0.4 - out, up.x - 1.6)), Math.min(Math.max(DECK.x1 - 0.4, Math.min(DECK.x1 - 0.4 + out, up.x + 1.6)), pos.x));
    pos.z = Math.max(Math.min(DECK.z0 + 0.4, Math.max(DECK.z0 + 0.4 - out, up.z - 1.6)), Math.min(Math.max(DECK.z1 - 0.4, Math.min(DECK.z1 - 0.4 + out, up.z + 1.6)), pos.z));
    pos.y = Math.max(DECK.y + 0.9, pos.y);
    // 舷で止めた視点も屋形へめり込ませない。軒の余白を含めて通路側へ戻す。
    // 11/18 ウ四・難：通路で沖を向く（屋形を背にする）と、ここで視点を舷の側（本人の前）へ押し出し、前を向いた視点に本人が写らなかった。
    //   屋形を背にした視点（本人と板壁の間）は壁が画面に入らないので、板壁の手前（三・〇五。矢倉の外壁二・七二＋手前の切り〇・三五）まで寄せてよい。
    //   本人の後ろ一・六m を保てる所で止め、本人より前へは出さない。総矢倉の前（舳先の側）も同じに、前の面の手前（五・〇）まで。
    if (pos.z > 4.45 && pos.z < 13.55 && Math.abs(pos.x) < 3.55) {
      // 総矢倉の前の面（五・五）の手前に立つ間（梯子の下まで）は、通路でなく前の側として扱う。通路の決まりで舷の側へ押すと本人の前へ回った。
      if (up.z <= 5.2) pos.z = Math.min(pos.z, Math.max(4.45, Math.min(5, up.z + 1.6)));
      else {
        const sd = up.x < 0 ? -1 : 1, ax = Math.abs(up.x);
        const lim = Math.abs(pos.x) < ax && sd * pos.x > 0 ? Math.max(3.05, Math.min(3.55, ax - 1.6)) : 3.55;
        if (sd * pos.x < lim) pos.x = sd * lim;
        // 11/19 クラウド持ち主（⑥写真 120秒・本人 (-3.6,7.8) 西の大筒の後ろ）：沖を向くと後ろの視点が板壁の手前へ押し戻され、
        //   本人との横の間が〇・五五m しか残らず、真上から甲板を見下ろして海が写らなかった。横の間が一・二m を切る時は、
        //   通路に沿って（艫か舳先の側へ）KZ_PASS_PULL まで引き、斜め後ろから肩越しに沖を見る（通路の内・板壁と舷の間のまま）。
        const ddx = pos.x - up.x, ddz = pos.z - up.z;
        if (Math.hypot(ddx, ddz) < 1.2) {
          const F = rt.flags;
          if (Math.abs(ddz) > 0.3 || !F.kzCamSide) F.kzCamSide = ddz < 0 ? -1 : 1;
          let nz = up.z + F.kzCamSide * Math.sqrt(Math.max(0, KZ_PASS_PULL2 - ddx * ddx));
          if (nz < 5.7 || nz > 13.3) nz = up.z - F.kzCamSide * Math.sqrt(Math.max(0, KZ_PASS_PULL2 - ddx * ddx));
          if (nz >= 5.7 && nz <= 13.3) pos.z = nz;
        }
      }
    }
  },
  // 東の船べりから離し、最初の持ち場へ向く。肩越しの視点を引く余地を残す。
  playerTaken: 0.2, // 10/30 開戦から舷を越えた先手と斬り合うので、bot が乗り口で囲まれて倒れた（0.3→0.2）。 10/28 旗艦の乗り込みで囲まれて倒れる事が五戦に二度あった（0.4→0.3）。// 狭い甲板で乗り込みの足軽に囲まれ、守り切る前に倒れていた（bot 10/26 に四度）。傷を半分に
  playerRegen: 0.03, // 打ち合いの合間（四秒当たらない間）はゆっくり命が戻る
  spawn: { x: 0, z: -4, heading: -Math.atan2(3, 4) },
  // 総矢倉（x±2.5・z5.5〜12.5）の脇を歩く間、肩越しの視点を船べり側へ離し、視線も外へ少し振る。
  // 黒い壁が画面の半分をふさがず、狭間と鉄板の継ぎ目が斜めに読める。甲板の外の時は何もしない。
  // 上の寄せた視点を、壁よけの後ろ引き（四歩・三歩）が総矢倉の脇へ戻さないようにする。
  cameraBodyClear(rt, c) {
    const p = rt.player.u.pos, ship = rt.flags.deckShip;
    if (!ship || p.y < DECK.y - 0.5 || p.y > DECK.y + 1.2) return true;
    const sx = p.x - ship.position.x, sz = p.z - ship.position.z;
    if (Math.abs(sx) < 2.6 || Math.abs(sx) > 5.6 || sz < 2 || sz >= 9.5) return true;
    return rt.flags.wallFrameAt !== rt.t; // 寄せた視点のある間は、壁よけの別の候補へ移さない。
  },
  // 沖を肩越しに見る間だけ、体を収めるための広角を抑える。広げると総矢倉の前の面が左の三割を占める。
  // 10/30：西の舷で肩越しに沖を見る間は、見下ろしを艫の西の舷（乗り込みの斬り合い）の胸の高さまで起こす。
  //   足もとばかりを映して、舷を越えた毛利勢が画面の上で切れないようにする。足が画面に収まる所までで止まる（共通の決まり）。
  camLookAt(rt) { return this.seaFrameRt === rt && this.seaFrameAt >= rt.t - 0.2 ? this.seaLook || KZ_MELEE_LOOK : null; },
  get maxFramedFov() { return this.seaFrameRt && this.seaFrameAt === this.seaFrameRt.t ? 48 : undefined; },
  frameCamera(rt, pos, look) {
    this.selfFrameMinDistance = 0;
    // 1/02 K0102KZYF：余韻と勝ちの札は、肩越しに退く毛利の船団を見る（kizugawa/yoin.js）。壁よけの向け直しはこの間止める
    if (rt.flags.kzYoin && KZ_YOIN.frameCamera(rt, pos, look)) {
      KZ_YOIN.clearNearFlags(rt.flags.deckShip, pos, look);
      const L = this.seaLook = this.seaLookV || (this.seaLookV = { x: 0, y: 0, z: 0 });
      L.x = look.x; L.y = look.y; L.z = look.z;
      this.selfFrameMinDistance = 99; rt.flags.wallFrameAt = rt.t; this.seaFrameRt = rt; this.seaFrameAt = rt.t;
      return;
    }
    KZ_YOIN.clearNearFlags(rt.flags.deckShip, null);
    const p = rt.player.u.pos, ship = rt.flags.deckShip;
    if (!ship || p.y < DECK.y - 0.5 || p.y > DECK.y + 1.2) return;
    const sx = p.x - ship.position.x, sz = p.z - ship.position.z;
    this.seaLook = null;
    // 11/8 kaito（向きが変えられない・左を向くと急にアングルが変わる・大筒の近くでアングルがおかしい）：
    //   一度でも視点を回したら、時間がたっても舷の決め打ちの構図へ引き戻さない。
    if ((rt.player.lookIdle ?? 99) < 0.2) rt.flags.seaViewManual = true;
    if (!S.autoCam || rt.flags.seaViewManual || (rt.player.lookIdle ?? 99) < 3) return;
    // 11/6 fixc0504（kaito 九7・十一2・critic60「カメラが屋形の板壁にぴったり寄り、画面の半分が壁」）：西の舷の通路では、
    //   視点を壁ぎわ（本人より内・壁の外一尺）の肩の高さに置き、視線を西の沖へ振る。壁は視点の後ろへ回り、乗り口・寄せる小早・沖の船団が正面に入る。
    //   東の舷（川口の側）も同じ形を左右に返す。
    if (Math.abs(sx) >= 2.6 && Math.abs(sx) <= 5.6 && sz > -13 && sz < 13) {
      const sd = Math.sign(sx);
      // 12/05 クラウド木津川口の持ち主（⑥写真 315秒・本人 (-3.7,7.9) 艫の西の通路）：板壁の手前へ押された視点が本人の後ろ一・六m・内へ〇・七m しかなく、
      //   背の旗と体が画面の真ん中を塞いで沖が見えなかった。通路に沿って後ろ二・六m へ引く（高さ・向き・壁ぎわの置き場は同じ）。
      pos.x = sd < 0 ? Math.min(ship.position.x - 2.75, p.x + 2.2) : Math.max(ship.position.x + 2.75, p.x - 2.2); pos.z = p.z - 2.6; pos.y = Math.max(pos.y, p.y + 2.7);
      const L = this.seaLook = this.seaLookV || (this.seaLookV = { x: 0, y: 0, z: 0 });
      L.x = p.x + sd * 4.5; L.y = p.y + 1; L.z = p.z + 2.5;
      look.x = L.x; look.z = L.z;
      this.selfFrameMinDistance = 99;
      rt.flags.wallFrameAt = rt.t;
      this.seaFrameRt = rt; this.seaFrameAt = rt.t;
      // 12/25 K1225KZQ（14:00 の回の⑥ (a)：①西の大筒で、味方の鉄砲衆が本人と視点の間に重なり、本人が隠れた）：
      //   総矢倉の脇の最後の構図と同じ半歩ずらし（K1224KZC）を、西と東の舷の沖を見る構図にも当てる。兵は動かさず消さない。?k1225kzq=0 で前。
      if (K1224KZC && K1225KZQ) { KZQ_EYE.x = p.x; KZQ_EYE.y = p.y + 1.58; KZQ_EYE.z = p.z; kzCamAvoidCrowd(rt, pos, KZQ_EYE, sd); }
      return;
    }
    if (Math.abs(sx) < 2.6 || Math.abs(sx) > 5.6 || sz < 2 || sz > 15) return;
    // 10/28 採点：まだ右半分が黒い壁。視点をもう少し船べりへ、視線を外の海と小舟の列へ振る。
    const sg = Math.sign(sx), out = ship.position.x + sg * Math.min(5.5, Math.abs(sx) + 2);
    if (sg * (pos.x - out) < 0) pos.x = out;
    look.x += sg * 2.6;
    // 10/29 採点：まだ右の四割が壁。最後の構図は視点から本人へ向くので、船べりの外から見ると視線が壁へ向く。
    // 総矢倉の前の端（z5.5）の近くでは、視点を壁ぎわ（本人より内）へ寄せて本人の後ろ二歩に縮め、
    // 視線を船の外寄りの舳先へ向ける。壁は視点の脇から後ろへ回り、画面の右の端の角だけになる。
    // 10/29 夜（二度目）：毛利の船団は西の沖から艫の側（-x・+z）に並ぶ。舳先を向くと船団は左の外、総矢倉が右の四割。
    // 西の舷で総矢倉より前に居る間は、視点を本人の内側・舳先寄りに置き、肩越しに西南西の沖を見る。
    // 総矢倉は視点の後ろへ回り、船団（大将の関船・小早の群れ・先手）が正面から右に並ぶ。
    if (sg < 0 && sz < 6.3) {
      if (!kzClearBack(rt, p, pos, KZ_SEA_TRY)) { pos.x = p.x + KZ_SEA_BACK.x; pos.z = p.z + KZ_SEA_BACK.z; }
      // 10/31：本人へ向け直すと屋形の前の面が左の三割を占める。視線を本人の先の沖（西）へ振り、屋形を左の端の一割に。
      look.x = p.x - 3; look.z = p.z + 4.5;   // 10/31 採点：乗り込みの斬り合いが画面の左へ寄り真ん中が海だけ。視線を艫の側へ振る
      this.selfFrameMinDistance = 99;
      rt.flags.wallFrameAt = rt.t;
      this.seaFrameRt = rt; this.seaFrameAt = rt.t;
      return;
    }
    // 10/30：西の舷の大筒（z8）に着いた間は、総矢倉の前の角（屋形の軒の外）から本人の肩越しに、艫の西の舷を見る。
    // 視線が屋形の壁と平行になり、壁は左の細い帯だけ。舷を越えた毛利勢との斬り合いと、寄せた小早・沖の船団が正面から右に入る。
    // 10/31 採点 70「船の壁が左を塞ぐ」：総矢倉の角（x-2.6）からでは屋形の板壁が左の四割を占めた。
    // 総矢倉の前の角の外から、視線を本人の先の沖（-x へ三十度）へ振る。屋形の板壁は左の端の細い帯だけ、沖の船団が正面から右に並ぶ。
    if (sg < 0 && sz < 9.5) {
      pos.x = ship.position.x - 2.6; pos.z = ship.position.z + 4.4;
      // 10/31 採点：乗り込みの斬り合いが画面の左へ寄り、真ん中が海だけ。視線を艫の側へ二十度振り、舷を越えた毛利勢と艫の味方を真ん中に入れる。
      look.x = p.x - 2.5; look.z = p.z + 4.5;
      this.selfFrameMinDistance = 99;   // 最後に本人へ向け直す構図（視線が壁と平行になる）をこの間だけ止め、沖へ振った視線を保つ
      rt.flags.wallFrameAt = rt.t;
      this.seaFrameRt = rt; this.seaFrameAt = rt.t;
      return;
    }
    if (sz < 9.5) {
      const back = Math.sign(pos.z - p.z) || 1;
      // 10/29 夜：3.56 では一段上の矢倉の床柱と梁（茶の箱）が視点の一歩先に来て、右の三割を暗い板でふさいでいた。
      // 船べりの楯板の内まで外へ出し、少し引く。総矢倉の前の面は二歩より遠くなり、鉄板の継ぎ目と狭間が読める。
      pos.x = ship.position.x + sg * 4.3;
      pos.z = p.z + back * 2.2; // 一歩より近いと体よけで外の肩へ逃げ、また壁を向く。二歩より近いと頭上へ上がり本人が画面の外へ出る。
      rt.flags.wallFrameAt = rt.t;
    }
  },
  // 11/1：共通の既定（本人へ四人が同時に打つ・構えずに受けた一太刀は命の五割）で bot が倒れて負けた。寄せる数・敵の強さ・大軍の見た目は変えず、
  //   一太刀を一割八分（侍は二割）に、刃を受けた後の4秒は次の刃を通さない（同じ一瞬に二太刀・三太刀を浴びない）。
  cutFloor: 0.35,
  world: {
    noFake: true,   // 11/13 K285：絵だけの兵を作らない。映る兵は全員 戦の中の本物
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物（MB係四）
    // 狭い甲板では、長く残る硝煙の幕が乗り口と沖の船を隠さない大きさにする。
    gunHazeScale: 0.3,
    // 名残だけでなく発砲直後の煙も、海風で小さく薄く散る（全戦の四方確認）。
    gunSmokeScale: 0.45,
    playerAtkMax: 2,   // 11/1：本人へ同時に打ち込むのは二人まで（共通の既定は四人・player_pressure.js）
    // 兵を作る側もこの印を見る。戦の表側の印だけでは武将の馬が残る。
    noHorse: true,
    // 舷と屋形の旗・旗持ちは保ち、無名の長柄兵の背旗だけを間引く。
    ordinaryFlagStride: 3,
    seaSound: 0.8, // 独自の水面でも、船べりに寄せて引く波を鳴らす。
    // 狭い船の弓兵数に合わせる。数十本の追加の矢と黒い着弾の影で甲板を覆わない。
    arrowRainPerBow: 1,
    // 立体の縞が甲板と海底をまたぐと床の破れに見える。矢と着弾の影は保つ。
    arrowRainGroundCue: false,
    // 味方の矢は本人に当たらないため、回避の警告も敵の斉射に限る。
    enemyArrowWarnings: true,
    naturalArrowRain: true,
    // 舷をまたぐ白黒の大輪で甲板を覆わない。矢・影・声と退き先の印は残す。
    arrowRainGroundCue: false,
    // 味方の斉射で大筒の持ち場から退かせない。敵の矢には従来の警告を使う。
    enemyArrowWarnings: true,
    // 一斉射の飾りの矢も床へ残さない。飛ぶ矢と人・船具へ刺さる矢は保つ。
    noGroundArrows: true,
    // 刺さった後も親の縮尺の変化を追い、抜け落ちる時まで矢の実寸を保つ。
    keepPinnedArrowSize: true,
    pinnedArrowAxisScale: true, // 斜めの矢も親の縦横の倍率を測り、長槍のように伸ばさない。
    // 描く直前に兵の体格が切り替わっても、刺さった矢の長さを保つ。
    pinnedArrowRenderScale: true,
    infantryWeight: true,
    lowHumanDetail: 16, // 目の前の兵を保ち、遠い兵の甲冑と骨の細部だけ軽くする。
    seed: 15786,
    southSun: false,   // 11/19 K365：南の日（既定）の外。前の日のまま
    // 舟の出発点と退き先（東へ430m・西へ350m）も場の内へ。
    // 舟上の兵だけが陸戦の端（176m）へ押し戻されるのを防ぐ。
    moveLim: 500,
    time: 'day', // 辰から午へ、共通の戦の時計で朝の光から続けて移ろう。
    fogFar: 360,
    // 陸戦の既定の八十メートルでは、迎える大船まで真っ白になる。
    // 船団の形を残す距離だけ延ばす。船や乗員の数・細かさは増やさない。
    battleViewDistance: 240,
    // 海風のある甲板を、鉄砲の硝煙だけで十八メートルの白い壁にしない。
    smokeFogFloor: 140,
    // 河口の沖を山で囲まない。遠い稜線だけを低く残す（位置と高さは推定）。
    mountainScale: 0.18,
    mountainHaze: 0.6,
    muddy: 0,
    contactFalls: true,
    settleSideFalls: true,
    settleFallenBody: true, // 軽い姿の亡骸も腰と胸を船板へ下ろし、胴だけを宙に残さない。
    noticeRepeatGap: 30,
    height,
    // 歩く高さの格子は保つ。描く地面だけ海底へ戻し、粗い三角形が
    // 船べりから斜めの崖となってはみ出すのを防ぐ。甲板は船自身の板で描く。
    prepareTerrain(W) {
      const geo = W.terrain.geometry, pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        if (Math.abs(pos.getX(i)) < 16 && Math.abs(pos.getZ(i)) < 24) pos.setY(i, -3);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals(); geo.computeBoundingBox(); geo.computeBoundingSphere();
    },
    // 11/6：船べりで止まった時の説明の字（blockedHint・railHint）は出さない（kaito_standard 五1）。欄干に沿って滑らせるだけにする。
    playerVelocity(rt, vx, vz) {
      const u = rt.player.u, p = u.pos, q = rt.flags.deckVelocity;
      q.x = vx; q.z = vz;
      if (p.y > DECK.y + 0.5) return q;
      const goal = rt.missionGuide?.marker;
      const at = goal ? (typeof goal.pos === 'function' ? goal.pos() : goal.pos) : null;
      // 外向きに押し続けた時だけ、欄干に沿って通り道へすべらせる。
      if (Math.abs(p.x) > 4.5 && vx * p.x > 0) {
        q.x = -Math.sign(p.x) * Math.min(Math.abs(vx), 0.8);
        if (Math.abs(vz) < 0.2) q.z = Math.sign((at?.z ?? 0) - p.z || 1) * Math.abs(vx) * 0.65;
      }
      if (Math.abs(p.z) > 11.8 && vz * p.z > 0) {
        q.z = -Math.sign(p.z) * Math.min(Math.abs(vz), 0.8);
        if (Math.abs(vx) < 0.2) q.x = Math.sign((at?.x ?? 3.8) - p.x || 1) * Math.abs(vz) * 0.65;
      }
      return q;
    },
    clear: () => true,
    trees: 0,
    tufts: 0,
    // 甲板の地面は木の色、甲板の縁から海の底へ落ちる所は鉄の舷の色（前は芝の色のまま、船の縁から緑の崖がはみ出して見えた）
    tint(x, z, h, c) {
      if (x > 180 && h > 0) { const k = Math.min(1, (x - 180) / 280); c.setRGB(0.22 + k * 0.13, 0.29 + k * 0.14, 0.24 + k * 0.18); }
      else if (h > DECK.y - 0.05) c.setRGB(0.37, 0.3, 0.23);
      else c.setRGB(0.15, 0.145, 0.13);
    },
    // 逃げる兵も自分が乗って来た舟へ戻る。海へ出た瞬間の退場をしない。
    fleeOut: () => false,
    guideMarkerWay: true,   // 画面の端の案内も、屋形を避ける地面の矢印と同じ向きにする
    guideWay(u, want) { return u.pos.y > DECK.y + 0.5 ? want : deckWay(u, want); },
    moveWay(army, u, want) {
      if (u.shipPost) {
        if (u.shipBoat || u.shipTransit?.active) return u.shipPost;
        // 槍衆・水夫と乗り込みの先手は、近い甲板の相手へ踏み込む。
        const t = u.target;
        // 12/19 15:50 UTC クラウド 木津川口の一時間の持ち主（act bot --mobile 1530・1534 の POSLOG：退いた九鬼〔持ち場 (3.8,6)〕が六m 内の敵を追って
        //   南の乗り口の口 (4〜5,10〜12) まで出て、守りの印も本人をそこへ呼び、本人が乗り口の毛利勢に囲まれ ③で倒れた〔④の 1141・1351 も同じ (4,12)〕）：
        //   退いた後の九鬼は持ち場から二・五m 内の敵だけ迎え、乗り口の口までは追わない（?k1219kzk=0 で前）
        if (deckPostGuard(u) && t && deckPostEnemy(u, t) && !(u.kzLeash && Math.hypot(t.pos.x - u.shipPost.x, t.pos.z - u.shipPost.z) > u.kzLeash)) return deckWay(u, want);
        return deckWay(u, u.shipPost);
      }
      if ((u.fleeing || u.group?.boat?.withdrawing) && u.group?.boat?.exit) return deckWay(u, u.group.boat.landing);
      const q = deckWay(u, want);
      // 11/18 cloud-31（cloud-36・ギ三・cloud-31 の見回り：乗り口の段で本人の組の鉄砲衆5〜6人が (-5,-12) の一点に重なって止まる）：
      //   舷の外の小早を狙う行き先は甲板の隅へ切り詰められ、全員が同じ点へ寄った。切り詰めた時は組の並びで舷に沿って一歩ずつずらす
      if (u.team === 0 && u.type === 'gun' && (Math.abs(q.x - want.x) > 0.5 || Math.abs(q.z - want.z) > 0.5)) {
        const k = ((u.slot ?? u.id ?? 0) % 6) - 2.5;
        if (Math.abs(q.x) > 4) q.z = Math.max(-11.8, Math.min(4.6, q.z + k * 1.1));
        else q.x = Math.max(-4.6, Math.min(4.6, q.x + k * 0.9));
      }
      // 待機する鉄砲衆は筒の台と砲手の持ち場を空ける。敵を迎える時は従来どおり。
      if (u.team === 0 && u.type === 'gun' && !u.target?.alive && q.x < -3.3) {
        for (const c of CANNONS) if (Math.abs(q.z - c.z) < 1.35) {
          q.z = c.z + (q.z < c.z ? -1.35 : 1.35);
          break;
        }
      }
      return q;
    },
  },

  *setup(rt) {
    // 11/18 16:55 クラウド持ち主（写真 owner1614_board_300s：③で画面の左三分の一を黒い隊旗がふさいだ）：旗持ちの隊旗（g.stds）は
    //   近い長柄よけ（nearLongWeaponRadius）の外で、狭い甲板では視点の三〜四m に立つ。視点の四・五m 内の立った隊旗は描かない（倒れた旗・遠い旗は共通のまま）
    // 12/25 K1225KZF（kaito 12/25 全アカウントの一番の禁止「映っている兵が近づくと消える」・K1222FLAG）：上の近い隊旗を描かない手は外す。
    //   旗も兵も消さず、画面を塞ぐ時は K1224KZC の視点の半歩ずらしで避ける。?k1225kzf=0 で前（近い旗を消す）。
    if (/[?&]k1225kzf=0(&|$)/.test(globalThis.location?.search || '')) { const us = rt.updateStandards; rt.updateStandards = function (dt) {
      us.call(this, dt);
      const c = this.camera?.position; if (!c || this.player?.fpK >= 0.5) return;
      for (const g of this.army.groups) if (g.stds) for (const s of g.stds) {
        const d = s.userData.std, u = s.userData.carrier;
        if (!d.down && u && !u.isPlayer && s.visible && Math.hypot(u.pos.x - c.x, u.pos.z - c.z) < 4.5) s.visible = false;
      }
    }; }
    { const P = rt.player, td = P.takeDamage, k = rt.def.cutFloor; P.takeDamage = function (a, s) { const m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow'; const d = td.call(this, a, s); return s && !s.isStruct && !m && d > 0 ? d * k : d; }; }   // 11/1：刃の一太刀を def.cutFloor 倍に（共通の一太刀五割・六割は変えず、この戦だけ）
    const W = rt.world;
    const F = rt.flags;
    // 長い負傷の文が格子の最小幅を押し広げ、命の棒まで枠外へ出るのを防ぐ。
    // 木津川の札だけに適用し、次の戦へ移る時に外す。
    yield 1; const hud = rt.hud.root, deckStyle = document.createElement('style');
    hud.classList.add('kizugawa-deck');
    deckStyle.textContent = `
html body #hud.kizugawa-deck .bl #h-hp.hp {
 width:100% !important; max-width:100%; min-width:0;
 grid-template-columns:minmax(0,1fr) auto !important;
}
html body #hud.kizugawa-deck .bl #h-hp.hp i { width:100%; min-width:0; }
html body #hud.kizugawa-deck .bl #h-hp.hp em,
html body #hud.kizugawa-deck .bl #h-hp.hp:is(.blood-loss,.deep) em {
 min-width:0; max-width:100%; justify-self:stretch;
 font-size:max(16px,calc(16px * var(--text-scale,1))) !important;
 white-space:normal; word-break:normal; overflow-wrap:anywhere;
}
@media (min-height:501px) {
 html body #hud.kizugawa-deck #battle-notices:not(.choosing),
 html body #hud.kizugawa-deck.mission-visible #battle-notices:not(.choosing):not(:has(#objectives.expand)) {
  left:auto !important; right:calc(208px + env(safe-area-inset-right, 0px)) !important;
  top:104px !important; width:min(320px, calc(100vw - 248px)) !important;
  gap:8px; max-height:calc(100% - 304px) !important;
 }
 html body #hud.kizugawa-deck #battle-notices:not(.choosing) > :is(#objectives,#battle-message),
 html body #hud.kizugawa-deck.combat-instruction #battle-notices:not(.choosing) #objectives:not(.expand) {
  position:relative !important; inset:auto !important; transform:none !important;
  width:100% !important; max-width:100% !important; min-width:0; height:auto !important; flex:0 0 auto;
 }
 html body #hud.kizugawa-deck #battle-notices #objectives:not(.expand) :is(li.cur,.obj-text,.obj-now,.battle-action),
 html body #hud.kizugawa-deck #battle-notices :is(#subtitle,.battle-notice) {
  min-width:0 !important; max-width:100% !important; height:auto !important; max-height:none !important;
  white-space:normal !important; overflow-wrap:anywhere; overflow:visible !important;
  line-height:1.5 !important; -webkit-line-clamp:unset; line-clamp:unset;
 }
}
`;
    yield 1; document.head.appendChild(deckStyle);
    kzHud(rt);
    const dispose = rt.dispose;
    rt.dispose = function () {
      if (this.disposed) return;
      hud.classList.remove('kizugawa-deck'); deckStyle.remove();
      F.foeSigns?.remove();
      try { dispose.call(this); } finally { disposeShipCaches(); }
    };
    W.cameraBlockFraction = (from, to) => {
      if (rt.player.fpK >= 0.5) return null;
      const cabin = rt.player.u.pos.y > DECK.y + 0.5 ? null : cabinCameraFraction(from, to);
      let mast = mastCameraFraction(from, to);
      // 12/05 物差し⑥：帆柱の一歩手前に立つと、当たりが目から〇・四mになり視点が頭の中へ入って本人が消え、
      //   背の旗竿だけが画面の中央を黒く塞いだ。一・六m より近い当たりは避けず、帆柱の近い透かし（nearShipPost）に任せる。
      if (mast !== null && mast * Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z) < 1.6) mast = null;
      return cabin === null ? mast : mast === null ? cabin : Math.min(cabin, mast);
    };
    // 12/27 10:00 UTC クラウド 木津川口の一時間の持ち主（物差し⑥・act bot 0921 の倒れた写真が甲板の板だけ・感想「何でやられたか分かるように」）：
    //   倒れた時の視点は、帆柱を避けて本人の横（南北）に置かれ、目だけ西の海の撃ち手へ向くので、本人が画面の外へ出ていた（_kz_downcam.js で置き場を照らした）。
    //   目の向きと本人の向きが二十五度より開く時は、本人が画面の中（横の二十五度の内）に入るまで目を本人の側へ回す（置き場・傷・札は同じ）。?k1227kzdc=0 で前
    if (!/[?&]k1227kzdc=0(&|$)/.test(globalThis.location?.search || '') && rt.player?.updateDownCamera) {
      const pl = rt.player, down0 = pl.updateDownCamera, dcF = new THREE.Vector3(), dcL = new THREE.Vector3(), dcQ = new THREE.Quaternion(), dcM = new THREE.Matrix4(), LIM = 25 * Math.PI / 180;
      pl.updateDownCamera = function (dt, camera) {
        down0.call(this, dt, camera);
        if (this.u.pos.y < DECK.y - 0.5) return;
        camera.getWorldDirection(dcF);
        const bx = this.u.pos.x - camera.position.x, bz = this.u.pos.z - camera.position.z;
        if (Math.hypot(dcF.x, dcF.z) < 1e-3 || Math.hypot(bx, bz) < 0.5) return;
        const yb = Math.atan2(bx, bz);
        let d = Math.atan2(dcF.x, dcF.z) - yb; d = Math.atan2(Math.sin(d), Math.cos(d));
        if (Math.abs(d) <= LIM) return;
        const ny = yb + Math.sign(d) * LIM, h = Math.hypot(dcF.x, dcF.z);
        dcL.set(camera.position.x + Math.sin(ny) * h * 12, camera.position.y + dcF.y * 12, camera.position.z + Math.cos(ny) * h * 12);
        dcM.lookAt(camera.position, dcL, camera.up); dcQ.setFromRotationMatrix(dcM);
        camera.quaternion.copy(dcQ); // 元の目の滑らかさは down0 の slerp がそのまま持つ（毎コマ同じ限りで切るので跳ねない）
      };
    }
    // 近接写真などで視点を直接置いた時も、追従中と同じ船べり・屋形を避ける。
    // 描く前にだけ呼び、他の戦には補正を登録しない。目の入れ物も使い回す。
    yield 1; const cameraEye = new THREE.Vector3(), cameraLook = new THREE.Vector3(), cameraProbe = new THREE.Vector3();
    W.clampDrawCamera = (camera) => {
      if (rt.player.fpK >= 0.5) return;
      camera.getWorldDirection(cameraLook).multiplyScalar(6).add(camera.position);
      const oldX = camera.position.x, oldY = camera.position.y, oldZ = camera.position.z;
      kizugawa.clampCamera(rt, camera.position);
      cameraEye.copy(rt.player.u.pos);
      cameraEye.y += 1.58 * (rt.player.u.mesh?.scale.y || 1);
      let hit = W.cameraBlockFraction(cameraEye, camera.position);
      // 11/18 ウ四・難：屋形を背にして板壁の手前まで寄せた視点（clampCamera）を、屋形の余白の当たりで本人の頭の上へ戻さない（帆柱の当たりは残す）
      if (hit !== null && kzBackOnCabin(rt.player.u.pos, camera.position) && mastCameraFraction(cameraEye, camera.position) === null) hit = null;
      if (hit !== null) {
        const distance = cameraEye.distanceTo(camera.position);
        camera.position.lerpVectors(cameraEye, camera.position, Math.max(0, hit - 0.25 / Math.max(0.25, distance)));
      }
      // 舷や屋形で肩まで寄った時は、通路に沿って引ける側を探す。
      const u = rt.player.u, p = camera.position;
      // 12/27 K1227KZCH（描く遊び手 663・705 秒：屋形の東の脇 (3.9,2.3,8.1) で壁よけの寄せが視点を目の高さ・横〇・一m まで戻し、
      //   手動の向き（manualView）か沖の構図（seaFrame）の間は下の持ち上げ（u.pos.y+2.4）を通らず、頭の中から屋形の板壁だけが写った）：
      //   向きの決まりに関わらず、横一m を切って目より低い視点は本人の頭の上（二・六五m）へ逃がし、本人へ向ける。
      if (K1227KZCH && u.alive && !rt.player.aiming && Math.hypot(p.x - u.pos.x, p.z - u.pos.z) < 1 && p.y < u.pos.y + 2.4) {
        p.y = u.pos.y + 2.65;
        camera.getWorldDirection(cameraProbe).multiplyScalar(3).add(p);
        cameraProbe.lerp(cameraEye, 0.6);
        camera.lookAt(cameraProbe);
      }
      // 10/31 採点「総矢倉の壁が左の三割五分を塞ぐ」：西の舷で沖を肩越しに見る構図（frameCamera の seaFrame）を置いた間は、
      //   ここで本人へ向け直したり屋形の角の外へ寄せ直したりしない（寄せ直すと視点が屋形の脇へ戻り、壁に沿って甲板の奥を向いた）。
      const seaFrame = rt.def.seaFrameRt === rt && rt.def.seaFrameAt >= rt.t - 0.1;
      // 手動時も上の衝突補正は通すが、壁よけを理由に選んだ向きを本人へ戻さない。
      const manualView = !S.autoCam || rt.flags.seaViewManual || (rt.player.lookIdle ?? 99) < 3;
      if (u.alive && !rt.player.aiming && u.pos.y <= DECK.y + 0.5 && !seaFrame && !manualView) {
        // 位置だけ戻して元の注視点を残すと、壁や足元へ向いたままになる。
        // 補正した時と目の前が屋形の時だけ、見通せる本人へ向け直す。
        const corrected = Math.hypot(p.x - oldX, p.y - oldY, p.z - oldZ) > 0.05;
        const blocked = cabinSightBlocked(p, cameraLook, p.y, cameraLook.y);
        if (corrected || blocked) cameraLook.copy(cameraEye);
        const shoulder = deckShoulderCamera(rt, p, cameraEye, cameraProbe);
        if (shoulder) cameraLook.copy(cameraEye);
        const distance = Math.hypot(p.x - u.pos.x, p.z - u.pos.z);
        const k = Math.max(0, Math.min(1, (2.2 - distance) / 0.7));
        // 本人を隠す共通判定（足元から2.3m未満）より常に上へ逃がす。
        // 中間の距離だけ肩の高さへ戻ると、人型の案内だけが床に残っていた。
        const height = u.pos.y + 2.4 + 0.25 * k;
        if (k > 0 && p.y < height) {
          p.y = height;
          cameraLook.lerp(cameraEye, k * 0.65);
        }
        if (corrected || blocked || shoulder || k > 0) camera.lookAt(cameraLook);
        // 屋形の南西の角の手前（西の通路の入口）では、肩越しを通路の側へ一歩半寄せる。屋形の黒い板壁の角を
        // 画面の左に大きく入れず、沖の船と煙を見通す（10/29 採点：手前の黒い柱が左をふさいだ）。向きはそのまま。
        if (u.pos.x < CABIN.x0 && u.pos.z > CABIN.z0 - 4 && u.pos.z < CABIN.z1 && p.z < CABIN.z0 + 0.5 && p.x > CABIN.x0 - 0.6) {
          camera.getWorldDirection(cameraProbe).multiplyScalar(6).add(p);
          p.x = Math.max(DECK.x0 + 0.5, Math.min(p.x, CABIN.x0 - 0.9));
          camera.lookAt(cameraProbe);
        }
        // 11/6 fixc0504（kaito 九7・十一2・critic60「カメラが屋形の板壁にぴったり寄り、画面の半分が壁」）：描く直前の最後の決め。
        //   総矢倉の脇の通路（|x| 2.6〜5.6）に居る間は、視点を壁ぎわ・本人の一歩半後ろ・頭の上に置き、視線を舷の外の沖と艫の乗り口へ向ける。
        //   壁は視点の後ろへ回り、寄せる小早・乗り口の斬り合い・退く船団が画面の真ん中に入る。
        const ax = Math.abs(u.pos.x);
        // 追従側で手動の向きを守っても、描く直前に同じ構図へ戻してはいけない。
        if (S.autoCam && !rt.flags.seaViewManual && (rt.player.lookIdle ?? 99) >= 3 &&
            ax >= 2.6 && ax <= 5.6 && Math.abs(u.pos.z) < 12.6) {
          const sd = Math.sign(u.pos.x);
          p.set(sd * 2.75, u.pos.y + 2.6, u.pos.z - 3);
          // 最後に置く構図も軒の外へ戻す。先に済ませた壁よけを上書きしない。
          kizugawa.clampCamera(rt, p);
          if (K1224KZC) kzCamAvoidCrowd(rt, p, cameraEye, sd);
          cameraLook.set(u.pos.x + sd * 2.5, u.pos.y + 0.9, u.pos.z + 5);   // 本人は画面の下の真ん中寄り、外の沖が右（西は左）に入る
          camera.lookAt(cameraLook);
        }
      }
      // 12/28 K1228KZWV（物差し⑥・描く act bot 1109・1114 の『勝ち負けが決まった所』の写真が二本とも屋形の板壁と帆だけで本人が写らない。
      //   本人 (0.6,2.3,4.8)＝総矢倉の前の面の〇・七m 手前、視点 (-0.3,7.0,2.1)：勝った後の見下ろしの止め〔player_camera の winView・下へ〇・三まで〕と
      //   屋形よけの高い視点が重なり、目が板壁へ水平に向いていた）：勝ちが決まった後（rt.over・勝ち鬨の四秒）だけ、本人の頭が画面の外なら目を本人の向こうへ向ける（本人が画面の下寄りに入る）。
      //   視点の置き場・他の時の向き・描く物は同じ（一コマに一度の射影だけ）。?k1228kzwv=0 で前
      // 1/02 K0102KZYN：余韻の目（kizugawa/yoin.js・船団を見る）が決めた間は、ここで甲板へ目を下げない（頭は yoin.js の視線の高さで画面に入れる）
      if (K1228KZWV && u.alive && (rt.over || rt.vicHoldUntil > rt.t) && !rt.player.aiming && !(rt.flags.kzYoin?.camOff != null && kizugawa.seaFrameRt === rt && kizugawa.seaFrameAt >= rt.t - 0.2)) {
        camera.updateMatrixWorld();
        cameraProbe.copy(cameraEye).project(camera);
        if (cameraProbe.z > 1 || Math.abs(cameraProbe.x) > 0.85 || cameraProbe.y < -0.8 || cameraProbe.y > 0.9) {
          // 本人の真上から見下ろさない（描く 1120 で目が真下へ向き、甲板が斜めに回って見えた）：本人の向こう三m・腰の高さを見る
          const hx = u.pos.x - p.x, hz = u.pos.z - p.z, hd = Math.max(0.5, Math.hypot(hx, hz));
          cameraLook.set(u.pos.x + hx / hd * 3, u.pos.y + 0.9, u.pos.z + hz / hd * 3);
          camera.lookAt(cameraLook);
        }
      }
    };
    // 共通の判定を包むのはこの戦の軍だけ。他の戦の壁には影響させない。
    const wallBetween = rt.army.wallBetween;
    rt.army.wallBetween = function (from, team, to, over, clear) {
      // 高さの違う舟と甲板の間では、船べり越しの槍の突き（over）を通さない。
      // 舟の乗員が甲板の本人を一方的に突き続け、本人からは届かなかった（bot 10/28）。乗り込んでから斬り合う。
      if (over && Math.abs((from.y ?? DECK.y) - (to.y ?? DECK.y)) > 0.6) over = false;
      return cabinDeckBlocked(from, to) || wallBetween.call(this, from, team, to, over, clear);
    };
    F.deckFallPoint = { x: 0, y: DECK.y, z: 0 };
    // 船板と海には陸の土煙・泥の足跡を出さない。東の岸では元の表現を使う。
    const puff = W.puff, dustCloud = W.dustCloud, footprint = W.footprint;
    W.puff = function (x, z, n) { if (x > 180 && this.heightAt(x, z) > 0) return puff.call(this, x, z, n); };
    W.dustCloud = function (x, z, big, environment) {
      if (x > 180 && this.heightAt(x, z) > 0) return dustCloud.call(this, x, z, big, environment);
    };
    W.footprint = function (x, z, hoof, rot) {
      if (x > 180 && this.heightAt(x, z) > 0) return footprint.call(this, x, z, hoof, rot);
    };
    // 警告も既存の知らせ枠へ入れる。任務に中央の札を重ねず、目線も動かさない。
    // 11/18 20:50 クラウド持ち主（描かずの数え：甲板で本人の二・五m 内まで来た毛利の侍13人のうち7人は、本人と刃を合わせる前に横の味方の足軽に討たれた＝刃の傷0 の訳）
    //   本人の三m 内で本人と向き合う毛利の侍には、味方の横槍の傷を四分の一に（敵の数・強さ・本人の傷は同じ。味方も振り続ける）
    { const H = rt.army.hooks, prev = H.rescueDamage;
      H.rescueDamage = (u, a, src) => {
        a = prev ? prev(u, a, src) : a;
        const P = rt.player.u;
        if (a > 0 && src && !src.isPlayer && src.team === 0 && u.team === 1 && u.type === 'samurai' && !u.shipBoat && !u.fleeing && P.alive &&
            Math.abs(u.pos.y - DECK.y) < 0.6 && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 3 && (u.target === P || u.swing?.target === P || u.atk?.target === P)) return a * 0.25;
        // 11/18 23:40 クラウド持ち主（POSLOG：大筒衆が③の乗り込みで討たれ尽くし、④以降は込め手0）：筒の脇の込め手は
        //   筒と楯板の陰に身を寄せている。持ち場の一・五m 内にいる間は受ける傷を半分に（討たれはする）
        // 12/23 クラウド 木津川口の一時間の持ち主（act bot 描かずの一秒ごとの写し：②の煙の中の小早の七人は本人のいる乗り口（−4,−8）へ上がったが、
        //   上がって七秒で一人残らず甲板の味方に討たれ、本人は一太刀も合わせなかった＝②の本人の討ち取り0）：①②の抜け駆けの組が甲板で本人の六m 内にいる間は、
        //   味方の傷を四分の一に（本人が迎える間を残す。人数・強さ・本人の受ける傷は同じ。味方も振り続ける）。?k1223kzt=0 で前
        if (K1223KZT && a > 0 && src && src.team === 0 && !src.isPlayer && u.team === 1 && u.group?.kzRaid && rt.flags.step <= 2 && !u.shipBoat && P.alive &&
            Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 6) return a * 0.25;
        // 12/23 13:00 クラウド 木津川口の一時間の持ち主（12/23 05:50 の残り：兵糧船の段は本人が大筒に立つ間に、乗り口へ上がった護衛の組を甲板の味方が討ち尽くし、
        //   段の百八十秒の本人の討ち取り0 の回がある）：⑥で甲板に上がった毛利方が本人の六m 内にいる間は、味方の傷を四分の一に（人数・強さ・本人の受ける傷は同じ）。?k1223kzh=0 で前
        // 12/23 15:10 クラウド 木津川口の一時間の持ち主（act bot --mobile 描かず 1504 の一秒ごとの写し：この四分の一が六m 内の全員に効き、甲板の毛利方が
        //   本人の一m 内に六〜十三人溜まって命110→26、段の三百秒で本人の討ち取り一人＝囲まれて斬り合えない）：四分の一は本人と刃を合わせている者（本人を狙い、
        //   順番待ちでない・三・五m 内）だけにし、溜まった後ろの者は味方が普通に討つ。?k1223kzq=0 で前
        if (K1223KZH && a > 0 && src && src.team === 0 && !src.isPlayer && u.team === 1 && rt.flags.step === 6 && !u.shipBoat && !u.fleeing && P.alive &&
            Math.abs(u.pos.y - DECK.y) < 0.6 && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < (K1223KZQ ? 3.5 : 6) &&
            (!K1223KZQ || (u.target === P || u.swing?.target === P || u.atk?.target === P) && !u.playerQueue)) return a * 0.25;
        if (a > 0 && u.group && u.group === rt.flags.gunners && u.shipPost && Math.hypot(u.pos.x - u.shipPost.x, u.pos.z - u.shipPost.z) < 1.5) return a * 0.5;
        // 12/23 23:40 クラウド 木津川口の一時間の持ち主（天王寺の関所 T=300 描かず：③の乗り口の段で本人の百m 内の味方0・敵46・点50。
        //   写し（味方の一人ずつの消え方）で元は舟の上の毛利の弓・鉄砲＝②〜③の百秒で甲板の味方三十二人が五人になり、討たれた者の大半が舟の矢だった）：
        //   九鬼の大船は高い船べりと楯板で囲う。甲板に立つ味方が舟に乗ったままの弓・鉄砲の矢玉を受けた時の傷を半分に（撃つ数・当たり・斬り合いの傷・本人の傷は同じ）。?k1223kzd=0 で前
        if (K1223KZD && a > 0 && src && src.shipBoat && !src.shipTransit?.active && (src.type === 'gun' || src.type === 'bow') && u.team === 0 && !u.shipBoat &&
            Math.abs(u.pos.y - DECK.y) < 0.6 && u.pos.x >= DECK.x0 && u.pos.x <= DECK.x1 && u.pos.z >= DECK.z0 && u.pos.z <= DECK.z1) return a * 0.5;
        return a;
      };
    }
    // 12/23 15:35 クラウド 木津川口の一時間の持ち主（act bot --mobile 描かず 1521 の倒れ：兵糧船の段 556秒、受けた傷の鉄砲 238＝乗り口へ寄せた護衛の小早の
    //   鉄砲衆が揺れる舟の上から十三m で撃ち続け、斬り合う前に命が尽きた）：大将船が崩れた後（⑤⑥）は、舟に乗ったままの鉄砲・弓の玉と矢が本人に当たった時の傷を
    //   半分に（揺れる舟から甲板の楯板越しに撃つ。撃つ数・当たり・斬り合いの傷は同じ）。?k1223kzu=0 で前
    yield 1; if (!/[?&]k1223kzu=0(&|$)/.test(globalThis.location?.search || '')) {
      const H = rt.army.hooks, prevPD = H.playerDamage;
      if (prevPD) H.playerDamage = (a, src) => {
        if (a > 0 && src && src.shipBoat && !src.shipTransit?.active && (src.type === 'gun' || src.type === 'bow') && rt.flags.step >= 5) a *= 0.5;
        return prevPD(a, src);
      };
    }
    rt.army.hooks.onArrowRain = (volley, under) => {
      if (!under || volley.team === rt.player.u.team || rt.t < 5 || rt.over || rt.ended || !rt.player.u.alive) return;
      rt.hud.notices.push('矢が来るぞ！　身を伏せよ！', 110, Math.max(3, volley.T + 0.4), 'warn',
        () => !rt.over && !rt.ended && rt.player.u.alive);
    };
    // 刺さった矢へ甲冑の拡大率を重ねず、飛んでいた時の長さを保つ。
    // 甲冑は遠近で骨へ付け替わるので、兵の縮尺が変わらない根へ留める。
    const pinArrow = rt.army.pinArrow;
    rt.army.pinArrow = function (a, life, parent, support = null) {
      if (parent && !support) for (const u of this.units) {
        if (u.armorWear?.root === parent) { parent = u.mesh; break; }
      }
      return pinArrow.call(this, a, life, parent, support);
    };
    // 床の矢を永続の束へ移すと、下の本数・寿命の制限から外れてしまう。
    // この甲板だけは一本ずつの寿命で片付け、人や舷に刺さる矢は従来どおり。
    const bakeArrow = rt.army.bakeArrow;
    rt.army.bakeArrow = function(a) {
      if (a.groundPinned && Math.abs(a.pos.y - DECK.y) < 0.3 &&
          a.pos.x >= DECK.x0 && a.pos.x <= DECK.x1 && a.pos.z >= DECK.z0 && a.pos.z <= DECK.z1) return;
      bakeArrow.call(this, a);
    };
    // 最後の姿勢で止まる前に床を決める。深手で倒れる兵にも同じ補正を通す。
    const animDeath = rt.army.animDeath;
    rt.army.animDeath = function (u, dt, near) {
      shipFall(u, rt.t);
      deckFall(rt, u);
      const impact = u.death?.deckPlaced && u.death.impactPending;
      animDeath.call(this, u, dt, near);
      // 胴が板に触れた瞬間だけ、甲冑の音へ船板の響きを重ねる。
      if (impact && !u.death.impactPending) this.play('stepWood', u.mesh.position, 0.55);
    };
    // 10/30：落ちた所の波紋が、細い白線の一筆の弧に見えた。幅を持たせ、泡の点の絵で切れ切れにする。
    yield 1; const ringGeo = new THREE.RingGeometry(0.6, 0.92, 24);
    const ringMat = new THREE.MeshBasicMaterial({ map: rigParts().foamMat.map, color: 0xc0d5d7, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
    yield 1; const boardGeo = new THREE.BoxGeometry(0.3, 0.055, 1.1);
    F.seaRemainsNext = 0;
    F.seaRemains = Array.from({ length: 24 }, () => {
      const ring = new THREE.Mesh(ringGeo, ringMat), board = new THREE.Mesh(boardGeo, shipMats().wood);
      ring.rotation.x = -Math.PI / 2; ring.visible = board.visible = false; rt.scene.add(ring, board);
      return { ring, board, flag: null, u: null, age: 0, x: 0, z: 0, bodyX: 0, bodyZ: 0 };
    });
    // 内部の史実札（HIST_A=根拠強い／HIST_B=推定復元／GAME_C=ゲーム補完）。表には出さない
    F.hist = { ships: 'HIST_A', atakebune: 'HIST_B', supply: 'HIST_A', deckFight: 'GAME_C', bay: 'HIST_B', windTide: 'GAME_C', flooding: 'GAME_C' };
    yield 1; F.noticeTimes = Object.create(null); F.nextBoardAt = 0;
    F.guardPost = { x: 3.8, z: 10.8 };
    F.guardWest = false;
    // 検索用の関数は準備時に一つだけ作り、毎コマ作らない。
    F.deckThreatFilter = (enemy) => {
      const from = F.deckThreatFrom;
      return !enemy.noTarget && !enemy.invuln && !enemy.isStruct && deckMeleeThreat(enemy) &&
        !rt.army.wallBetween(from.pos, -1, enemy.pos);
    };
    // 持ち場を離れられない槍兵が沖の乗員を狙うと、近い乗り込み勢にも応戦せず止まる。
    // 乗り込みの先手も、歩ける範囲と同じ条件で相手を選び直す。射手と砲手は元の判断を保つ。
    F.deckPostThreatFilter = (enemy) => deckPostEnemy(F.deckPostFrom, enemy) &&
      !rt.army.wallBetween(F.deckPostFrom.pos, -1, enemy.pos);
    const thinkNow = rt.army.thinkNow;
    rt.army.thinkNow = function (u) {
      thinkNow.call(this, u);
      if (!deckPostGuard(u) || !u.alive || u.fleeing || u.woundOut || u.rearWound ||
          u.downed || u.noTarget || u.group.routed || u.group.order === 'retreat' ||
          u.target && deckPostEnemy(u, u.target) && !this.wallBetween(u.pos, -1, u.target.pos)) return;
      F.deckPostFrom = u;
      u.target = this.nearestEnemy(u, 12, F.deckPostThreatFilter);
      u.watch = null;
      // 相手を見失った時も沖への行き先を残さず、持ち場へ戻って迎える。
      // 到着後は歩行を終え、甲板へ上がった敵を次の判断で探す。
      const post = deckWay(u, u.shipPost);
      u.moveTo = u.target || Math.hypot(post.x - u.pos.x, post.z - u.pos.z) <= 0.6 ? null : post;
    };
    // 11/6 fixc0504（kaito 二2・critic60）：陸の戦の共通の声を、海の上で言わせない。
    //   「横槍が入った」「一番槍は我らの組」（船を守る戦）・勝っている最中の怯えの声（このままでは皆…・死にとうない）。
    //   怯えは命が三割を切った時だけ残す。
    const say0 = rt.say;
    rt.say = function (who, text, ...rest) {
      if (typeof text === 'string') {
        if (/横槍|一番槍|に続け！|に遅れるな！|騎馬|馬を|死に場所/.test(text)) return false;   // 11/6 fixc0823：まだ何も起きない開戦七秒の「ここが死に場所ぞ」も外す
        if (/持ちませぬ|数が違いすぎる|皆、討たれまする|死にとうない|母に|次は、わしか|我らだけでは/.test(text) &&
          (F.bigSunk || F.ending || !rt.player.u.alive || rt.player.u.hp > rt.player.u.maxHp * 0.3)) return false;
      }
      return say0.call(this, who, text, ...rest);
    };
    // この戦だけ、同じ供船への使番は最初の一度にする。
    yield 1; const bark = rt.bark.bind(rt);
    rt.bark = (text, warn) => {
      if (text === '使番が供船の兵へ走った') {
        if (F.escortRunnerSeen) return;
        F.escortRunnerSeen = true;
      }
      bark(text, warn);
    };
    // 11/6 fixc0823（五1）：陸の「横槍の手柄」の説明の字を海の上で出さない。
    rt.onFlankHit = (g) => {
      if (true || g.flankAwarded) return;
      const hits = Math.min(6, g.flankHits);
      if (hits <= (F.flankHintHits || 0) || hits !== 1 && hits !== 3 && hits !== 6) return;
      F.flankHintHits = hits;
      rt.bark(`横槍の手柄：同じ隊へ横から${hits}回命中。六回で達成`);
    };
    F.small = []; F.boarders = []; F.seaShips = []; F.deckVelocity = { x: 0, z: 0 }; F.botDeckGoal = { x: 0, z: 0 };
    // 海に共通の遠景処理が陸戦の兵を立てないよう、この戦の水面を伝える。
    W.inWaterAt = (x, z) => W.heightAt(x, z) < 0;
    W.def.fleeWay = (army, u, goal) => u.group?.boat?.alive && u.group.boat.exit ? deckWay(u, u.group.boat.landing) : goal;
    F.step = 0; F.ek = 0; F.ak = 0; F.deckRepelled = 0; F.sunk = 0; F.doused = 0; F.supplyPassed = 0; F.supplyStopped = 0; F.cannonHits = 0;
    // 船の上では馬に乗らない
    const P = rt.player;
    yield 1; if (P.mounted) { rt.army.setMounted(P.u, false); P.mounted = false; }
    P.canRide = false; P.u.pos.y = DECK.y;
    // ---- 海（world の川面は岸の線で歩ける所を切るので使わず、ここで海の面だけを張る） ----
    yield 1; const sea = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000, 64, 64), seaMaterial(rt));
    sea.rotation.x = -Math.PI / 2; sea.position.y = 0; sea.receiveShadow = true;
    yield 1; rt.scene.add(sea);
    F.sea = sea; F.waveAt = -1;
    // 山の視程は元が共有。層ごとに分け、掛け算で全層の値を変えない。
    for (const m of W.mountains.children) {
      const u = m.material.uniforms, layer = u.layer.value;
      u.vis = { value: W.mountU.vis.value };
      u.color.value.setHex([0x293f38, 0x465a56, 0x637471][layer]);
    }
    // 波がしらと舷の飛沫は一つの描画にまとめ、準備した形を使い回す。
    yield 1; const foam = new THREE.InstancedMesh(rigParts().foam, new THREE.MeshBasicMaterial({ map: rigParts().foamMat.map, color: 0xc2d4d0, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -60 }), 640); // 航跡を描いた白い帯にしない（手本の屏風・写真の淡い泡）。11/17 クラウド kaito2：0.24 では舷の泡も航跡も見えず、舟が水に浮いた板に見えた。泡を赤く塗って撮ると、多くが ±0.24m うねる海の面の下に潜っていた→奥行きを手前へずらして海の面の上に出し（舟の胴には隠れる）、濃さ 0.6
    yield 1; foam.instanceMatrix.setUsage(THREE.DynamicDrawUsage); foam.frustumCulled = false;
    for (let i = 0; i < 640; i++) foam.setColorAt(i, _wakeTint.setScalar(1)); // 航跡の後ろほど薄れる色を一つの描画で
    foam.count = 0; foam.name = 'water-foam'; F.foam = foam; yield 1; rt.scene.add(foam);
    // 11/6 fixc0823（critic60「船の下に影も波も無い」）：船の周りの水を、胴の影と映り込みで暗くする（一つの描画）。
    {
      const c = document.createElement('canvas'); c.width = 64; c.height = 128;
      const g = c.getContext('2d'), img = g.createImageData(64, 128);
      for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) {
        const dx = Math.max(0, Math.abs(x - 31.5) / 32 - 0.55) / 0.45, dy = Math.max(0, Math.abs(y - 63.5) / 64 - 0.7) / 0.3;
        const a = Math.max(0, 1 - Math.hypot(dx, dy)), p = (y * 64 + x) * 4;
        // 陰の濃さは透明度でなく、透過用の画像が読む緑の成分へ入れる。
        img.data[p] = img.data[p + 1] = img.data[p + 2] = Math.round(255 * a * a);
        img.data[p + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      const map = new THREE.CanvasTexture(c);
      const shade = new THREE.InstancedMesh(rigParts().foam, new THREE.MeshBasicMaterial({ color: 0x08161a, alphaMap: map, transparent: true, opacity: 0.68, depthWrite: false }), 96);
      shade.instanceMatrix.setUsage(THREE.DynamicDrawUsage); shade.frustumCulled = false; shade.count = 0; shade.renderOrder = -1;
      shade.name = 'water-shade'; F.waterShade = shade; rt.scene.add(shade);
      const dispose = rt.dispose;
      rt.dispose = function () { shade.dispose(); shade.material.dispose(); map.dispose(); dispose.call(this); };
    }
    yield 1; const flash = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 5), new THREE.MeshBasicMaterial({ color: 0xffcc66 }));
    // 11/17 クラウド kaito2（司令塔の名指し：大筒・焙烙の水柱）：薄緑の七角の円錐が一つ、膝の高さに立つだけで、水柱に見えなかった。
    //   中の太い柱と、外へ開く細い飛沫の筋六本を一つの形にまとめ、根元は海の色・上ほど白く透ける。高さは 1.4m→最大 3.4m・幅 2 倍（一つの描画のまま）。
    yield 1; const splashGeo = (() => {
      // 12/12 持ち主 kizugawa（写真 60秒：飛沫の細い円錐七本の先が白く尖り、舷の上に白い紙の星のように浮いて見えた）：
      //   色に透け（四つ目の値）を持たせ、上へ行くほど・外の筋の先ほど薄く消える霧の柱にする（形・描く数は同じ・重さ増えず）。?k1212spl=0 で前
      const fade = K1212SPL, parts = [], col = (g, spray) => { const p = g.attributes.position, w = fade ? 4 : 3, c = new Float32Array(p.count * w); for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, p.getY(i) + 0.5)); c[i * w] = 0.62 + k * 0.36; c[i * w + 1] = 0.72 + k * 0.27; c[i * w + 2] = 0.72 + k * 0.26; if (fade) c[i * w + 3] = spray ? Math.max(0, 0.75 - k * 1.1) : Math.max(0, 1 - k * k * 0.9); } g.setAttribute('color', new THREE.BufferAttribute(c, w)); return g; };
      // 中の柱は上ほど広がって崩れる（尖った円錐にしない）。外の飛沫は大きく傾けて開く
      { const g = new THREE.CylinderGeometry(0.5, 0.26, 1, 9, 3, true), p = g.attributes.position;
        for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.5, a = Math.atan2(p.getZ(i), p.getX(i)), r = 1 + 0.35 * Math.sin(a * 3 + y * 7) * y; p.setXYZ(i, p.getX(i) * r, p.getY(i) - (y > 0.95 ? 0.1 * Math.sin(a * 5) : 0), p.getZ(i) * r); }
        parts.push(col(g)); }
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * Math.PI * 2 + 0.3, h = 0.5 + (i % 3) * 0.14, g = new THREE.ConeGeometry(0.12, h, 5, 1, true);
        g.rotateZ(Math.PI); g.translate(0, h / 2 - 0.5, 0); g.rotateZ(0.6 + (i % 2) * 0.2); g.rotateY(a); g.translate(Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3);
        parts.push(col(g, true));
      }
      return mergeGeometries(parts, false);
    })();
    yield 1; const splash = new THREE.Mesh(splashGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide }));
    flash.visible = splash.visible = false; yield 1; rt.scene.add(flash, splash);
    F.salvo = { flash, splash, at: -100, next: 12, shot: 0, muzzle: { x: 0, y: 0, z: 0 }, hit: { x: 0, y: 0, z: 0 } };
    yield 1; seaAmbientInit(rt);
    // 自船の外れ弾も海へ落とす。供船の水柱と形・材質を共有し、一発ずつ使い回す。
    const cannonSplash = splash.clone(); rt.scene.add(cannonSplash);
    F.cannonSplash = { mesh: cannonSplash, at: -100 };
    yield 1; cannonFxInit(rt);
    prepareHouroku(rt);
    // 船の上に草は生えない（足もとの草の群れを隠す）
    if (W.nearGrass) W.nearGrass.visible = false;
    // 自船と、三艘ずつ二手をなす五艘の供船（並びは推定）。船を板で繋がない。
    yield 1; F.deckShip = hull(W, 0, DECK.z0, DECK.z1, 11, true); addWake(F.deckShip, 5.5, 26); rt.scene.add(F.deckShip); uttaOn(rt);   // K1889：この戦の倒れは立って始まる録りから選ぶ（束の形を焼く前に立てる）
    // 11/6 fixc0504（kaito 八1・九6・critic60「空と海に網戸のような点々の壁」）：自船の帆・帆柱・櫓・旗は、共通の「手前の点描」で
    //   網目に透かさない（大きな帆が空いっぱいの点々の板に見えた）。視線をふさぐ時は cameraBlockFraction で視点を寄せる。
    yield 1; F.deckShip.traverse((o) => {
      if (!o.isMesh) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m && !m.isShaderMaterial) m.userData.camNearSolid = true;
    });
    yield 1; addDeck({ ...DECK, name: '大船の甲板' });
    // 屋形の床下へ兵が入り込まない。梯子で上甲板へ登った後は通せる。
    solidRect(0, 9, CABIN.x1 - CABIN.x0, CABIN.z1 - CABIN.z0, 0, YAG_Y);
    // 床下の板囲いは通れず、槍も届かない。視点だけの壁にすると、
    // 壁越しの敵へ構えの札が出る。上甲板と手前の梯子は通せる高さに限る。
    const cabinHalf = 11 * 0.45 / 2 - 0.1;
    yield 1; for (const [ax, az, bx, bz] of [
      [-cabinHalf, 5.5, cabinHalf, 5.5], [-cabinHalf, 12.5, cabinHalf, 12.5],
      [-cabinHalf, 5.5, -cabinHalf, 12.5], [cabinHalf, 5.5, cabinHalf, 12.5],
    ]) {
      const wall = solidSeg(ax, az, bx, bz, 0.06);
      wall.naka = -1; wall.yBot = DECK.y; wall.yTop = YAG_Y - 0.15;
      INTERIOR_WALLS.push(wall);
    }
    // 見える船べりで止める。接舷口の低い留めだけは、小舟が着くと開けて乗り込みを通す。
    const rail = (ax, az, bx, bz) => { const s = solidSeg(ax, az, bx, bz, 0.12); s.yBot = DECK.y - 0.2; s.yTop = DECK.y + 1.25; return s; };
    yield 1; rail(DECK.x1, DECK.z0, DECK.x1, DECK.z1);
    rail(DECK.x0, DECK.z0, DECK.x1, DECK.z0);
    rail(DECK.x0, DECK.z1, SOUTH_X - 1.1, DECK.z1); yield 1; rail(SOUTH_X + 1.1, DECK.z1, DECK.x1, DECK.z1);
    let railZ = DECK.z0;
    F.shipMouths = [];
    for (const c of CANNONS) {
      rail(DECK.x0, railZ, DECK.x0, c.z - 1.1); railZ = c.z + 1.1;
      const s = rail(DECK.x0, c.z - 1.1, DECK.x0, c.z + 1.1);
      s.struct = { alive: true, opened: false };
      F.shipMouths.push({ from: 'w', z: c.z, solid: s });
    }
    yield 1; rail(DECK.x0, railZ, DECK.x0, DECK.z1);
    const stern = rail(SOUTH_X - 1.1, DECK.z1, SOUTH_X + 1.1, DECK.z1); stern.struct = { alive: true, opened: false };
    yield 1; F.shipMouths.push({ from: 's', z: DECK.z1, solid: stern });
    // ---- 東の低い砂州と川口。岸壁状の箱と尖った丘を、緩い岸へ替える。 ----
    { const coast = new THREE.MeshStandardMaterial({ color: 0x3a4838, roughness: 1 });
      const bank = new THREE.PlaneGeometry(480, 800, 24, 40);
      bank.rotateX(-Math.PI / 2); bank.translate(420, 0, 0);
      const p = bank.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
      bank.computeVertexNormals();
      const shore = new THREE.Mesh(bank, coast); shore.receiveShadow = true; rt.scene.add(shore);
      F.shoreMesh = shore;
    }
    yield 1; { const n0 = rt.scene.children.length;
      addEstuaryReeds(rt.scene);
      // 11/14 K143（kaito「船が動かない・向きを変えられない」）：岸・葦・遠い陸・海底は自船の進みと向きに合わせて動かす（甲板の当たりは固定）
      F.scenery = [F.shoreMesh, ...rt.scene.children.slice(n0), W.terrain, W.farLand].filter(Boolean)
        .map((o) => { o.updateMatrix(); return { o, m0: o.matrix.clone() }; });
      F.ship = { x: 0, z: 0, head: 0, rate: 0 };
      // 舵：艫の西の隅。ここに立って左右を押すと舵を切る（足は舵に留める）
      const tiller = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.2, 6), new THREE.MeshStandardMaterial({ color: 0x5a3e24, roughness: 0.9 }));
      tiller.rotation.x = Math.PI / 2 - 0.35; tiller.position.set(HELM.x, DECK.y + 0.9, HELM.z + 0.4); rt.scene.add(tiller); F.tiller = tiller;
    }
    // ---- 供の大安宅船（自船と合わせて九鬼の大船六艘。形と動きだけの軽い船） ----
    yield 1; F.escorts = [[38, -42], [76, -84], [-40, 56], [-2, 98], [36, 140]].map(([x, z]) => {
      const m = atakeLite(W); addCrew(m, ATK_TOP + 0.1, 18, true); m.position.set(x, 0, z); m.rotation.y = -Math.PI / 4; rt.scene.add(m);
      return { m, x, z, homeX: x, homeZ: z, deckY: ATK_TOP + 0.1, alive: true, t: { x, z }, sortie: false };
    });
    // 滝川の白船は九鬼の列の後ろ（川口の側）に添う。戦の手順には加えず、浮かべるだけ。
    yield 1; { const m = atakeLite(W, true);
      // 旗は九鬼の七曜・織田の木瓜でなく、滝川の丸に竪木瓜（一つの材質を六本で使う）
      const flagMat = new THREE.MeshStandardMaterial({ map: flagTexture('takigawa'), roughness: 1, side: THREE.DoubleSide });
      m.traverse(o => { if (o.isMesh && SHIPFLAGS.mats.includes(o.material)) o.material = flagMat; });
      addCrew(m, 2.6, 14, true); m.position.set(84, 0, 46); m.rotation.y = -Math.PI / 4; rt.scene.add(m); F.whiteShip = m; }
    // 低画質も船首・船尾に布の旗を立てる。中央の通り道へ平らな大旗を置かない。
    yield 1; rt.scene.add(tawara(W, 3, 9, 0.2, 2));
    // 大筒（西の舷）
    F.guns = CANNONS.map((c) => {
      const m = taihou(shipMats());
      compactShip(m);   // 帯・台・支えを材質ごとに一つの形へ（一門で十二回描いていた）
      m.scale.setScalar(0.75); m.position.set(c.x - 0.8, DECK.y + 0.72, c.z);
      // 視点に近い台や支えも薄くする。筒だけ薄くして木の塊が残るのを防ぐ。
      // 大筒だけ専用の材質にし、他の船具へ波及させない。
      for (let i = 0; i < m.children.length; i++) {
        const part = m.children[i]; part.material = part.material.clone(); part.material.transparent = true;
        part.onBeforeRender = (_renderer, _scene, camera) => {
          const p = camera.position, x = Math.max(m.position.x - 1.28, Math.min(m.position.x + 1.28, p.x));
          const u = rt.player.u.pos, dx = u.x - p.x, dy = u.y + 1 - p.y, dz = u.z - p.z;
          // 筒の中心だけでは、長い筒尾や台が体を隠す時に取りこぼす。
          // 筒と台を囲う箱へ視線を通し、全部品を一緒に避ける。
          let enter = 0, exit = 1;
          for (let axis = 0; axis < 3; axis++) {
            const origin = axis === 0 ? p.x : axis === 1 ? p.y : p.z;
            const direction = axis === 0 ? dx : axis === 1 ? dy : dz;
            const center = axis === 0 ? m.position.x : axis === 1 ? m.position.y - 0.25 : m.position.z;
            const radius = axis === 0 ? 1.4 : axis === 1 ? 0.65 : 0.6;
            if (Math.abs(direction) < 0.00001) {
              if (Math.abs(origin - center) > radius) { exit = -1; break; }
            } else {
              const a = (center - radius - origin) / direction, b = (center + radius - origin) / direction;
              enter = Math.max(enter, Math.min(a, b)); exit = Math.min(exit, Math.max(a, b));
              if (enter > exit) break;
            }
          }
          // 目が筒へ入り込む時と、自分の体を隠す時だけ避ける。
          // 見ているだけで四歩先の筒まで透かし、台を幽霊のように残さない。
          const near = Math.hypot(p.x - x, p.y - m.position.y, p.z - m.position.z) < 0.85 ||
            enter <= exit;
          part.material.opacity = near ? 0.18 : 1; part.material.depthWrite = !near; part.castShadow = !near;
        };
        part.onAfterRender = () => { part.material.opacity = 1; part.material.depthWrite = true; part.castShadow = true; };
      }
      rt.scene.add(m);
      return { ...c, m, cd: 0, post: { x: c.x + 1.6, y: DECK.y, z: c.z } };
    });
    aimInit(rt, F.guns);
    // ---- 九鬼嘉隆の手（自分の持ち場）と、鉄砲衆 ----
    yield 1; F.kuki = yield* allyGroupK(rt, { name: '九鬼嘉隆の手', fixed: true, fullStrength: true, anchor: { x: 1, z: 4 }, facing: Math.PI, formation: 'ring', spacing: 1, aggro: 4 },
      dress([{ type: 'samurai', n: 1, o: { name: '九鬼嘉隆', invuln: true, keepInvuln: true, horse: false, hat: 'kabuto_m', haori: 0 } }, { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 3 }, { type: 'bow', n: 3 }], ODA));   // 11/8 kaito「船の上は鉄砲・弓・大筒・水夫が主」：槍は乗り口の守りの三人だけ
    F.kukiU = F.kuki.units[0];
    // 11/18 クラウド：九鬼の手が崩れると、九鬼本人も隊の崩れ（routStep）で背を向け、甲板の外へ出て戦場から外され（leaveField→despawn）『深手』で負けた（act bot 九回に一度・636秒）。大将船の旗本は逃げ場の無い船の上で崩れない
    F.kuki.noRout = true;
    // 11/18 クラウド k365-cloud-03：九鬼が倒れた訳を bot の跡（botDbg）に残す（act bot で七回に一度『深手を負った』。倒す処理 kill を通らない）
    yield 1; { const K = F.kukiU; let v = K.alive; Object.defineProperty(K, 'alive', { get() { return v; }, set(x) { if (!x && v && !F._kukiWhy) F._kukiWhy = Math.round(rt.t) + ' ' + (new Error().stack || '').split('\n').slice(2, 7).map((l) => l.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+\/src\//, '').replace(/:\d+\)?$/, '')).join('<'); v = x; }, configurable: true }); }
    // 11/18 クラウド k365-cloud-03：九鬼は四割で止まる作り（下の update）なのに、命の判定を通らない倒し方で倒れ『深手を負った』で負けた（act bot 11/18 退く段 738秒・矢）。
    //   この戦の army だけ、九鬼を倒す呼び出しを四割の手負いに替える（史実で生き延びる大将）。
    yield 1; { const army = rt.army, kill0 = army.kill.bind(army), K = F.kukiU;
      army.kill = (t, src) => { if (t === K && t.alive) { t.hp = Math.max(t.hp, t.maxHp * 0.4); t.invuln = true; return; } return kill0(t, src); }; }
    yield 1; F.postGuards = F.kuki.units.filter((u) => u.type === 'ashigaru').slice(0, 3);
    for (const u of F.postGuards) u.shipPost = { x: u.pos.x, y: DECK.y, z: u.pos.z };
    // 陸戦用の接近判断で沖へ行き先を作らせず、船上の列から各兵が射撃・応戦する。
    yield 1; F.teppo = yield* allyGroupK(rt, { name: '船の鉄砲衆', fixed: true, noAI: true, order: 'hold', fullStrength: true, anchor: { x: -4, z: -1 }, facing: -Math.PI / 2, formation: 'line', ranks: 1, width: 15, spacing: 1.1, aggro: 30 },   // 11/8 critic60（五4「鉄砲がほとんど聞こえない」）：寄せる小早へ遠くから撃ち始める
      dress([{ type: 'samurai', n: 1 }, { type: 'gun', n: 14 }], ODA));
    F.teppo.ranks = 1;
    // 等間隔の列では、大筒の台をよけた兵が同じ場所へ集まる。
    // 屋形脇は二人にし、三人を広い前甲板の控え列へ分ける。
    // 人数と西向きの守りを保ち、大筒三門の後ろと屋形への通路を空ける。
    yield 1; const gunPosts = [-11.2, -9.8, -6.6, -5.4, -4.2, -3, -1.8, 1.8, 3, 4.2, 9.4, 11.8]
      .map((z) => ({ x: -4, z }));
    yield 1; for (const z of [-10.5, -6, -2.4]) gunPosts.push({ x: -2, z });
    F.teppo.slotPos = postOf(gunPosts);
    for (const u of F.teppo.units) {
      const q = gunPosts[u.slot];
      u.pos.set(q.x, DECK.y, q.z);
    }
    // 艫（屋形の脇から後ろ）の甲板にも、鉄砲衆と水夫の群れ。屋形の脇の通り道と大筒の後ろは空ける（10/29 採点：甲板の味方が一人に見えた）。人数と持ち場は推定。
    // 11/19 クラウド k365-cloud-03：屋形の東脇（幅三m）は南の乗り口への通り道で、乗り口の守りが舷際に一列で寄る所。東の四人が通り道に立っていたので、
    //   二人は屋形の手前の舷際へ、二人は西の舷へ移す（人数は同じ）。※中学生 bot の (3,8) の止まりはこれとは別（指の棒の向き。連絡帳）
    const sternPosts = [{ x: -3.1, z: 6.3 }, { x: -2.9, z: 10.2 }, { x: -4.5, z: 10.9 }, { x: -3.2, z: 12.4 }, { x: 5.05, z: 4.8 }, { x: 5.05, z: 3.7 }, { x: -5.0, z: 12.3 }, { x: -4.9, z: 5.6 }];
    yield 1; F.stern = yield* allyGroupK(rt, { name: '艫の鉄砲衆と水夫', fixed: true, fullStrength: true, anchor: { x: 0, z: 10 }, facing: -Math.PI / 2, formation: 'line', ranks: 1, width: 8, spacing: 1, aggro: 0.5 },
      dress([{ type: 'gun', n: 4 }, { type: 'ashigaru', n: 4, o: { hat: 'hachimaki', sode: false, kote: 0, armor: 0x4a3b2c } }], ODA));   // 11/8 鉄砲四と、具足を着けない水夫四
    yield 1; F.stern.slotPos = postOf(sternPosts);
    for (const u of F.stern.units) {
      const q = sternPosts[u.slot % sternPosts.length];
      u.pos.set(q.x, DECK.y, q.z); u.shipPost = { x: q.x, y: DECK.y, z: q.z };
    }
    // 11/8 kaito（大筒が勝手に撃つ）：三門の大筒それぞれの脇に、玉を込める大筒衆を一人ずつ立てる（主人公の立つ所は空ける）
    yield 1; F.gunners = yield* allyGroupK(rt, { name: '大筒衆', fixed: true, fullStrength: true, anchor: { x: -3.6, z: 0 }, facing: -Math.PI / 2, formation: 'line', ranks: 1, width: 3, spacing: 1, aggro: 0 },
      dress([{ type: 'ashigaru', n: 3, o: { hat: 'hachimaki', sode: false, kote: 0 } }], ODA));
    F.gunners.stay = true;
    yield 1; { const gp = CANNONS.map((c) => ({ x: c.x + 1.0, z: c.z - 0.9 }));
      F.gunners.slotPos = postOf(gp);
      for (const u of F.gunners.units) { const q = gp[u.slot % gp.length]; u.pos.set(q.x, DECK.y, q.z); u.shipPost = { x: q.x, y: DECK.y, z: q.z }; } }
    F.oda = [F.kuki, F.teppo];
    yield 1; for (const g of F.oda) for (const u of g.units) { const q = deckWay(u, u.pos); u.pos.set(q.x, DECK.y, q.z); }
    // 九鬼も沖の敵を追わず、屋形の持ち場で迎え撃つ。退避時は同じ道の判断で東脇へ歩く。
    yield 1; F.kukiU.pos.set(1, DECK.y, 4); F.kukiU.shipPost = { x: 1, z: 4 }; F.kukiU.allyOk = true;
    F.kukiU.shipCommander = true;
    // 大将は屋形の手前で下知を出し、槍の守りが前、鉄砲衆が西の舷。
    F.deckLost = 0; F.fireDanger = 0; F.roofPost = { x: 1, y: DECK.y, z: 4 };
    const n = RANKS[rt.G.rank].squad;
    yield 1; if (n) {
      // 11/8 kaito（海の戦に槍が多い）：自分の組の半分は鉄砲。乗り口を守る槍は残す
      const m = Math.min(n, 15), guns = Math.floor(m / 2);
      rt.makeSquad({ x: 2, z: 0 }, 0, guns ? [{ kind: 'spear', n: m - guns }, { kind: 'gun', n: guns }] : [{ kind: 'spear', n: m }]);
      for (const g of rt.squadGroups) {
        g.formation = 'column'; g.colW = 3; g.width = 3; g.spacing = 0.8;
        for (const u of g.units) { const q = deckWay(u, g.slotPos(u.slot, g.initial)); u.pos.set(q.x, DECK.y, q.z); }
      }
    }
    // ---- 遠くの毛利の船団（小早を並べた影） ----
    F.boats = [];
    F.far = [];
    let fleetK = 0;
    // 11/18 持ち主（act bot 段4の討ち取り0・probe：段4に入る時には小早が出尽くし、大将船を待つ間に寄せが一艘も来ない）：
    //   後ろの列に、大将船の段まで控える小早を六艘足す（i≥36。荷船の控え・兵糧船には数えない）。
    yield 1; for (let i = 0; i < 42; i++) {
      const b = i % 6 === 0 && i < 36 ? sekibune(true) : kobaya();
      // 小早の先手は既に包囲へ寄せている。大将船だけは後ろで待つ。
      // 先頭の小早は既に西の舷へ寄せている。大筒を待つ間にも槍で乗り込みを防げる。
      const vanguard = i >= 3 && i <= 9 && i % 6 !== 0;
      b.position.set(i === 0 ? -85 : vanguard ? -28 - (i > 6 ? 14 : 0) : -70 - (i % 9) * 26, 0, i === 0 ? 26 : vanguard ? (i % 3 - 1) * 10 : 35 + Math.floor(i / 9) * 38);
      // 10/31 点付け「敵船が小さい」：残りの船団は本人の向き（持ち場から南西の沖）の前の四十〜八十歩に、扇に並べる（数は同じ）。
      //   味方の安宅船と供船の周りは空ける。
      if (i && !vanguard) { const q = frontFleet()[fleetK++]; if (q) b.position.set(q[0], 0, q[1]); }
      b.rotation.y = Math.PI * 3 / 4;
      rt.scene.add(b);
      // 11/18 クラウド k365-cloud-03（一枚表 ③ ✕・cloud-27「船の甲板に数人」）：沖の小早の乗員を八人から十二人に、着物の色を少し明るく（夜の海で黒く潰れていた）
      addCrew(b, i % 6 === 0 && i < 36 ? 1.3 : 0.65, 12);
      if (i >= 36) b.userData.flagGuard = true;
      compactShip(b);
      F.far.push(b);
    }
    // 11/6 fixc0504（kaito 一1・十二2・critic60「六百余艘に囲まれる圧が見えない。見えるのは十数艘」）：南西の沖、百十〜二百五十mに
    //   本物の小早と関船を五十四艘、四重の弧に並べる（乗員は描かない遠い船・束ねて描く）。退きの段では木津浦へ下がる（update）。
    F.mass = [];
    yield 1; for (let i = 0; i < 54; i++) {
      const row = i % 4, k = Math.floor(i / 4), a = -1.6 + k * (3.2 / 13) + row * 0.05;   // 11/17 K358（写真の目）：西の乗り口から沖を見ても船団が画面に入らなかった。弧を南と西へ広げる（艘数は同じ）
      const d = 110 + row * 38 + (k % 3) * 6;
      const b = i % 5 === 0 ? sekibune(true) : kobaya();
      if (i % 5 === 0) b.userData.sekibune = true;
      b.position.set(-30 + Math.sin(a - Math.PI * 3 / 4) * d, 0, 30 + Math.cos(a - Math.PI * 3 / 4) * -d);
      b.rotation.y = Math.PI * 3 / 4 + Math.sin(i * 1.7) * 0.25;
      rt.scene.add(b); compactShip(b); F.mass.push(b);
      b.userData.home = { x: b.position.x, z: b.position.z };   // 包む持ち場（甲板の座標）。自船が進んでも櫓で付いて来る（update）
    }
    // 11/19 係 army-05（kaito「天王寺レベルの軍勢」・60秒の本物 201→千八百以上）：舟の乗員を増やす。供の大船は一艘 80 人（九鬼の約八百二十の比）、
    //   沖の船団の関船（毛利の安宅）は一艘 48 人・遠い列（外の三重）の小早は 30 人ずつ本物を乗せる（沖の船団の一番近い列は乗り込みに出す控えのまま）。
    //   舟の甲板は列で並べ直す（kzGrid）。乗せた舟は F.mass から外して F.seaShips へ（自船の動きに付く・退きの段は mass と同じに沖へ下がる）
    // 11/28 クラウド 木津川口の持ち主（K673 kaito の評価の紙「実兵500人超：第二次木津川口は、見た目の大軍を維持しながら近景実兵数を減らすべき」）：
    //   パソコンの見なしで60秒の本物の兵 534 人（供船の兵 329）。乗り込みに出ない沖の舟の乗り手を、パソコンでも減らす
    //   （供船 80→24・関船 48→24・遠い小早 30→12・見張りの小早 24→16）。画面の両軍の人数は kizugawa.force の 820／4800 のまま。船の数・遠い船団の束（六百艘）は同じ
    const kzGrid = (b, cols, dx, dz, z0) => b.group.units.forEach((u, i) => { u.shipLocal = { x: (i % cols - (cols - 1) / 2) * dx, z: z0 + Math.floor(i / cols) * dz }; });
    yield 1; for (const e of F.escorts) { e.kzEscort = true; shipCrew(rt, e, 0, KZ_LEAN ? KZ_LN(8, 16) : 24, true, true); kzGrid(e, KZ_LEAN ? 3 : 4, 1.1, 0.9, -8); F.seaShips.push(e); for (const u of e.group.units) u.kzHost = true; }
    // 12/28 T12（K1226t・docs/specs/k1226t_fune_1228.md）：兵の枠（150）を 130〜290m 沖の舟が先に使い切り、手前 22〜109m の見張りの舟が八艘とも二人だった。
    //   ?k1226tf=1（既定は切）：手前の舟を先に乗せ、沖の舟は近い順に最後へ。枠・船の数は同じ。途中で寄せる乗り込みの舟は枠が埋まっていても作りの人数で出す（capKeep。段の敵が減らないように）・味方の小舟は 4 人
    const massCrew = () => { const near = K1226TF ? new Map(F.mass.map((m, i) => [m, i])) : null; if (near) F.mass.sort((p, q) => Math.hypot(p.position.x, p.position.z) - Math.hypot(q.position.x, q.position.z)); F.mass = F.mass.filter((m, i0) => { const i = near ? near.get(m) : i0;
      const sek = !!m.userData.sekibune; if (!sek && i % 4 < 1) return true;
      const b = { m, x: m.position.x, z: m.position.z, homeX: m.position.x, homeZ: m.position.z, t: { x: m.position.x, z: m.position.z }, alive: true, ranged: false, kzMass: true, deckY: sek ? 1.3 : 0.65, landed: false };
      shipCrew(rt, b, 1, KZ_LEAN ? (sek ? KZ_LN(12, 16) : KZ_LN(8, 10)) : sek ? 24 : 12, false, false);
      if (sek) kzGrid(b, 4, 1.2, 0.9, -3); else kzGrid(b, 3, 0.8, 0.85, -4);
      b.group.dmgMult = 0.35; for (const u of b.group.units) u.kzHost = true; F.seaShips.push(b); return false;
    }); };
    if (!K1226TF) { yield 1; massCrew(); }
    yield 1; for (let i = 0; i < 2; i++) {
      const m = F.far[1 + i]; m.userData.departed = true;
      const b = { m, x: m.position.x, z: m.position.z, t: { x: -45 - i * 15, z: -28 + i * 64 },
        alive: true, ranged: true, deckY: 0.65, landed: false };
      b.x = -52 - i * 12; b.z = -16 + i * 36; m.position.set(b.x, 0, b.z);
      shipCrew(rt, b, 1, 8, false, true); F.boats.push(b); F.seaShips.push(b);
      // 12/12 20:30 UTC クラウド 木津川口の一時間の持ち主（act bot --mobile 描かず 2022 の一本：②火消しの段 179〜212秒、火の脇 (-3,-8) で
      //   沖四十五〜五十m のこの二艘の鉄砲に一発31 を七度受け倒れた＝見張りの舟（0.35）と違い本人への倍が無く満額だった）→本人へ当たる時だけ見張りの舟と同じ 0.35（味方への強さ・撃つ数は同じ・?k1212kzr=0 で前）
      if (b.group && !/[?&]k1212kzr=0/.test(globalThis.location?.search || '')) b.group.dmgMultPlayer = 0.35;
      const e = F.escorts[2 + i], small = kobaya();
      // 小型供船の数と位置は補完。六艘の大安宅船には含めない。
      const R = rigParts();
      if (!R.odaFlagMat) R.odaFlagMat = new THREE.MeshStandardMaterial({ map: flagTexture('kuki'), side: THREE.DoubleSide, roughness: 0.9 });
      small.userData.flag.material = R.odaFlagMat;
      small.position.set(e.x - 18, 0, e.z + 24); small.rotation.y = -Math.PI / 4; rt.scene.add(small);
      const a = { m: small, x: small.position.x, z: small.position.z, homeX: small.position.x, homeZ: small.position.z,
        t: { x: small.position.x, z: small.position.z }, deckY: 0.65, alive: true, support: true };
      shipCrew(rt, a, 0, K1226TF ? 4 : 8, false, true); F.seaShips.push(a);
    }
    // 11/13 クラウドH（全32戦の陣の厚み）：本人の甲板から三十〜六十mの扇の小早八艘に本物の乗員（鉄砲・弓）を乗せ、船の上の二線にする。
    //   乗り移る小早（launch）は後ろの列から出る。乗員が半ば討たれた舟から退き、乗り込みの段（③）で半分・二十秒後に残りが沖へ下がる（④の大将船の大筒の筋を塞がない）＝層が時間差で剥がれる。
    F.pickets = [];
    yield 1; const pick = F.far.map((m, i) => [m, i, Math.hypot(m.position.x, m.position.z)]).filter(([m, i, d]) => i && !m.userData.departed && d > 36 && d < 58)
      .sort((a, b) => Math.atan2(a[0].position.z, a[0].position.x) - Math.atan2(b[0].position.z, b[0].position.x));
    yield 1; if (typeof location !== 'undefined' && /[?&]noreserve\b/.test(location.search)) pick.length = 0;   // 前後の比べ専用
    for (let k = 0; k < pick.length && F.pickets.length < 8; k += Math.max(1, Math.floor(pick.length / 8))) {
      const m = pick[k][0]; m.userData.departed = true;
      const b = { m, x: m.position.x, z: m.position.z, t: { x: m.position.x, z: m.position.z }, alive: true, ranged: true, picket: true, deckY: 0.65, landed: false };
      shipCrew(rt, b, 1, KZ_LEAN ? KZ_LN(12, 16) : 16, false, true); kzGrid(b, 3, 0.8, 0.85, -4); F.seaShips.push(b); F.pickets.push(b);   // 11/19 係 army-05：見張りの舟も 24 人（天王寺レベルの軍勢）
      b.group.dmgMult = 0.35; for (const u of b.group.units) u.picket = true;
    }
    if (K1226TF) { yield 1; massCrew(); }
    yield 1; F.waterShips = [...new Set([F.deckShip, ...F.escorts.map(b => b.m), F.whiteShip, ...F.far, ...F.seaShips.map(b => b.m)])];
    // 六百余艘のうち六百艘を表す。遠い船は一つにまとめ、兵の判断を動かさない。
    yield 1; F.distantFleet = new THREE.Group();
    const R = rigParts(), M = shipMats(), D = R.dummy;
    const distant = new THREE.InstancedMesh(KOB.body, M.board, 564);
    // 遠い船の漕ぎ手は一艘に四人（百メートルより先の豆粒。八人では九万面になっていた）
    yield 1; const crews = new THREE.InstancedMesh(CREW.body, CREW.mat, 564 * 4);
    // 11/17 クラウド（持ち主 kizugawa・物差し③幟の林）：200秒の写真で沖の船団が一艘一旒の点で、大軍の幟の林に見えなかった。
    //   手前の六列（百四十四艘）だけ、舷の左右に小さな幟を一本ずつ足す。同じ束（InstancedMesh）に足すので描く回数は増えない。
    const FRONT = 144, NF = 564 + FRONT * 2;
    yield 1; const flags = new THREE.InstancedMesh(KOB.flag, R.flagMat, NF);
    const poles = new THREE.InstancedMesh(KOB.mast, M.dark, NF);
    yield 1; const angle = Math.PI * 3 / 4, sn = Math.sin(angle), cs = Math.cos(angle);
    for (let i = 0; i < 564; i++) {
      // 先手は霧の手前へ。船団の奥まで同じ形・材質を使い、兵の判断は動かさない。
      const x = -130 - (i % 24) * 18, z = 115 + Math.floor(i / 24) * 20;
      D.position.set(x, 0, z);
      D.rotation.set(0, angle, 0); D.scale.set(1, 1, 1); D.updateMatrix(); distant.setMatrixAt(i, D.matrix);
      for (let j = 0; j < 4; j++) {
        const lx = (j % 2 ? 1 : -1) * 0.6, lz = -3 + Math.floor(j / 2) * 3;
        D.position.set(x + lx * cs + lz * sn, 1.25, z - lx * sn + lz * cs);
        D.updateMatrix(); crews.setMatrixAt(i * 4 + j, D.matrix);
      }
      D.position.set(x - 3.8 * sn, 2.3, z - 3.8 * cs);
      D.updateMatrix(); poles.setMatrixAt(i, D.matrix);
      D.position.set(x - 3.8 * sn, 2.9, z - 3.8 * cs);
      D.rotation.y = angle + Math.PI / 2; D.updateMatrix(); flags.setMatrixAt(i, D.matrix);
      if (i < FRONT) for (let j = 0; j < 2; j++) {
        const lx = j ? 1.05 : -1.05, lz = 0.6 + j * 1.4, px = x + lx * cs + lz * sn, pz = z - lx * sn + lz * cs, k = 564 + i * 2 + j;
        D.rotation.set(0, angle, 0); D.scale.set(1, 0.8, 1); D.position.set(px, 2.0, pz); D.updateMatrix(); poles.setMatrixAt(k, D.matrix);
        D.rotation.y = angle + Math.PI / 2 + (j ? 0.25 : -0.25); D.scale.set(0.75, 0.75, 0.75); D.position.set(px, 2.75, pz); D.updateMatrix(); flags.setMatrixAt(k, D.matrix);
      }
      D.scale.set(1, 1, 1);
    }
    yield 1; F.distantFleet.add(distant, crews, flags, poles); shipSeaHaze(F.distantFleet); rt.scene.add(F.distantFleet);
    // 沖の奥に毛利方の大船（安宅）の列。霧に半ば溶ける影として並べ、兵の判断も毎コマの処理も足さない。
    yield 1; { const R = rigParts(), M = shipMats(), D = R.dummy, N = 11, sc = 1.7, line = new THREE.Group();
      if (!R.flagMat) R.flagMat = new THREE.MeshStandardMaterial({ map: flagTexture('mori'), side: THREE.DoubleSide, roughness: 0.9 });
      if (!R.flagGeo) R.flagGeo = shipFlagGeometry(0.6, 1.6);
      const hulls = new THREE.InstancedMesh(SEK, M.board, N), huts = new THREE.InstancedMesh(R.box, M.board, N * 2);
      const roofs = new THREE.InstancedMesh(R.box, M.dark, N * 2), masts = new THREE.InstancedMesh(R.pole, M.dark, N * 2);
      const flags = new THREE.InstancedMesh(R.flagGeo, R.flagMat, N * 2);
      const head = Math.PI * 0.6, sn = Math.sin(head), cs = Math.cos(head);
      const at = (x, z, lx, y, lz) => D.position.set(x + lx * cs + lz * sn, y, z - lx * sn + lz * cs);
      for (let i = 0; i < N; i++) {
        // 北の沖に斜めの一列。始めの向き（北北西）の見える距離（二百四十メートル）の内に置き、
        // 小早の群れ（手前百五十メートルまで）より奥へ。間を少しずつ崩し、同じ間隔の柵に見せない。
        const x = -125 + i * 17 + (i * 7) % 5, z = 162 + i - (i % 3) * 5;
        D.rotation.set(0, head, 0); D.scale.setScalar(sc); D.position.set(x, 0, z); D.updateMatrix(); hulls.setMatrixAt(i, D.matrix);
        for (const [k, w, h, d, y] of [[0, 6.4, 2.8, 7.6, 3.6], [1, 4.2, 2.0, 5.0, 6.0]]) {
          at(x, z, 0, y, -10); D.scale.set(w, h, d); D.updateMatrix(); huts.setMatrixAt(i * 2 + k, D.matrix);
          at(x, z, 0, y + h / 2 + 0.25, -10); D.scale.set(w + 1.4, 0.5, d + 1.4); D.updateMatrix(); roofs.setMatrixAt(i * 2 + k, D.matrix);
        }
        for (const [k, lz, mh] of [[0, 2, 13], [1, -16, 9]]) {
          at(x, z, 0, mh / 2 + 1.5, lz); D.scale.set(4, mh, 4); D.updateMatrix(); masts.setMatrixAt(i * 2 + k, D.matrix);
          at(x, z, 0, mh + 0.2, lz); D.rotation.set(0, head + Math.PI / 2, 0); D.scale.setScalar(2.2); D.updateMatrix(); flags.setMatrixAt(i * 2 + k, D.matrix);
          D.rotation.set(0, head, 0);
        }
      }
      // 沖の大船も小早と同じ船団に属し、大将船が崩れた後は木津浦へ退く。
      line.add(hulls, huts, roofs, masts, flags); shipSeaHaze(line); F.distantFleet.add(line);
    }
    // 12/12 重さ（持ち主 kizugawa）：沖の船団（小早 564艘・漕ぎ手・幟・大船の列）は一番近い船でも本人から百八十m余り先で、
    //   肩越しの描く距離（cam.far 150m）の外なのに、iPhone 高で毎コマ約十六万三角（一コマの四分の一）を送っていた。
    //   束ごとの箱（船団と一緒に動く・回る）が今の描く距離の外にある時だけ、その束を描かない。
    //   一人称（240m）・上からの引き（600m）・写真など、届く時は今まで通り全部描く。兵・判断・動きには触れない。
    yield 1; {
      const fleet = F.distantFleet, parts = [], box = new THREE.Box3();
      fleet.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(fleet.matrixWorld).invert();
      fleet.traverse((o) => {
        if (!o.isMesh) return;
        const b = new THREE.Box3();
        if (o.isInstancedMesh) { o.computeBoundingBox(); b.copy(o.boundingBox); } else { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.copy(o.geometry.boundingBox); }
        b.applyMatrix4(o.matrixWorld).applyMatrix4(inv);   // 船団の中の座標の箱（帆・旗の揺れの分は下の余り）
        parts.push({ o, b });
      });
      const before = rt.scene.onBeforeRender;
      rt.scene.onBeforeRender = function (r, sc, cam, target) {
        before.call(this, r, sc, cam, target);
        if (!cam || !cam.isPerspectiveCamera) { for (const p of parts) p.o.visible = true; return; }
        const lim = cam.far + 12;
        for (const p of parts) { box.copy(p.b).applyMatrix4(fleet.matrixWorld); p.o.visible = box.distanceToPoint(cam.position) < lim; }
      };
    }
    // 石山と堺を数百メートルの中に並べた箱の町は外す。
    // 古い河道・町の位置を確定できる資料が揃うまで、縮めた代用品で補わない。
    // 堺沖の別の織田船団。三艘の影は所在を示すだけで、史料の船数や九鬼の六艘には数えない。
    // 関船の形・旗を共有し、戦う兵や毎コマの処理を増やさない。船の寸法も縮めない。
    yield 1; { const R = rigParts(), D = R.dummy;
      const ships = new THREE.InstancedMesh(SEK, shipMats().board, 3);
      const flags = new THREE.InstancedMesh(R.flagGeo, new THREE.MeshStandardMaterial({ map: flagTexture('oda'), side: THREE.DoubleSide, roughness: 0.9 }), 3);
      const poles = new THREE.InstancedMesh(R.pole, shipMats().dark, 3);
      for (let i = 0; i < 3; i++) {
        D.position.set(120 + i * 24, 0, 260 + i * 32); D.rotation.set(0, -Math.PI / 4, 0); D.scale.set(1, 1, 1); D.updateMatrix(); ships.setMatrixAt(i, D.matrix);
        D.position.y = 3.6; D.updateMatrix(); flags.setMatrixAt(i, D.matrix);
        D.position.y = 2.25; D.scale.y = 4.5; D.updateMatrix(); poles.setMatrixAt(i, D.matrix);
      }
      shipSeaHaze(ships); shipSeaHaze(flags); shipSeaHaze(poles);
      rt.scene.add(ships, flags, poles);
    }

    // 十六世紀の大坂湾：浅い水域と砂州、淀川・大和川の河口の濁り（今の埋立地や港の岸壁は無い）
    yield 1; const shoal = new THREE.MeshStandardMaterial({ color: 0x6a7a72, roughness: 0.4, transparent: true, opacity: 0.55 });
    yield 1; const sand = new THREE.MeshStandardMaterial({ color: 0x9a9070, roughness: 1 });
    const silt = new THREE.MeshStandardMaterial({ color: 0x6e6a52, roughness: 0.6, transparent: true, opacity: 0.6 });
    yield 1; for (const [x, z, r] of [[170, -20, 70], [200, 80, 60]]) { const sh = new THREE.Mesh(new THREE.CircleGeometry(r, 20), shoal); sh.rotation.x = -Math.PI / 2; sh.position.set(x, 0.05, z); rt.scene.add(sh); }
    yield 1; for (const [x, z, r] of [[150, -60, 14], [185, 40, 10]]) { const sb = new THREE.Mesh(new THREE.CircleGeometry(r, 14), sand); sb.rotation.x = -Math.PI / 2; sb.position.set(x, 0.12, z); rt.scene.add(sb); }
    yield 1; { const sl = new THREE.Mesh(new THREE.CircleGeometry(90, 20), silt); sl.rotation.x = -Math.PI / 2; sl.position.set(240, 0.08, -70); rt.scene.add(sl); }
    // この海戦の山だけ、手前の山肌を霞の一色へ埋めない。奥の山ほど従来の霞へ近づける。
    yield 1; for (const m of W.mountains.children) m.material.uniforms.vis = { value: W.mountU.vis.value };
    F.noticeAt = 0;
    // 大筒へ向かう遊び手から見える左舷へ先手を寄せる。十八メートルを九秒で寄せ、
    // 鉤縄の二秒と乗り移りの一・八秒を経て、開戦十三秒ほどで斬り合う。
    // 先手の小早は、遊び手が屋形の西脇から艫を向いた時に写る z=8 の舷へ、開戦三秒ほどで着ける（10/30 開戦25秒の画面に乗り込みが写らなかった）。
    yield 1; const first = this.launch(rt, 'w', 8);
    if (first) {
      first.sp = 2;
      first.x = first.t.x - 6; first.z = first.t.z;
      first.m.position.set(first.x, 0, first.z); first.m.rotation.y = Math.PI / 2;
      syncShipCrew(rt, first);
    }
    // 毛利の先手は③の乗り込みで登場する。①の砲撃・②の消火より先に甲板へ置かない。
    // 持ち場を艫に固め、屋形の前（大将の所）へは攻め上らない。人数は推定。本物の兵の総数は二百人以内のまま。
    F.openingBoardSpawn = () => {
      // 船尾の限界より奥の持ち場は、経路補正で同じ一点へ潰れる。
      // 西の通路に間隔を取り、大筒の横は内側の一列だけにする。
      // 11/18 夜50-31：前の七つ (-2.3〜-4.5, 4〜7.9) は九鬼 (1,4) の六歩内で、乗り口の段の間ずっと「九鬼の危機」が立ち、
      //   本人の所へ敵を向ける仕組みと新手の乗り込みが止まっていた（描かずの通し 236〜388秒）。九鬼から六歩より外の艫の奥へ下げる。
      const posts = [{ x: -4.5, z: 9.3 }, { x: -3.4, z: 9.3 }, { x: -4.5, z: 10.5 }, { x: -3.4, z: 10.5 },
        { x: -4.5, z: 11.7 }, { x: -3.4, z: 11.7 }, { x: -4.5, z: 8.1 },
        { x: -2.3, z: 9.3 }, { x: -2.3, z: 10.5 }, { x: -2.3, z: 11.7 }, { x: -1.2, z: 10.5 },
        { x: -1.2, z: 11.7 }, { x: -0.1, z: 10.5 }, { x: -0.1, z: 11.7 }];
      const g = enemyGroup(rt, { name: '舷を越えた毛利勢', faction: 'mori', fixed: true, fullStrength: true, noGuard: true,
        anchor: { x: -4, z: 11 }, order: 'hold', facing: Math.PI, width: 2, spacing: 0.8, seekRange: 4, aggro: 4, morale: 80 },
        dress(K1211K ? [{ type: 'samurai', n: 1, o: { hat: 'kabuto_m' } }, { type: 'ashigaru', n: 2, o: { spear: 'su' } }] : [{ type: 'samurai', n: 1, o: { hat: 'kabuto_m' } }, { type: 'ashigaru', n: 13, o: { spear: 'su' } }], MORI));
      g.kzBoardGuard = true; // 持ち場の近くでは踏み込み、相手の間合いの外で立ち尽くさない。
      g.slotPos = postOf(posts);
      // kaito_play_1211 の15（目の前に敵が急に湧く）：十四人を艫の甲板へ一度に立てていた。鉤縄の掛かった舷の際（三か所）から三人ずつ、
      //   一秒おきに舷を越えて上がり、持ち場へ歩く（数・強さは同じ十四人）。?k1211k=0 で前
      const hooks = [8.6, 10.4, 11.6];
      const put = (us) => us.forEach((u, i) => { const q = posts[u.slot % posts.length];
        if (K1211K) u.pos.set(DECK.x0 + 0.5, DECK.y, hooks[i % hooks.length]); else u.pos.set(q.x, DECK.y, q.z);
        u.heading = Math.PI / 2; u.shipPost = { x: q.x, y: DECK.y, z: q.z }; });
      put(g.units);
      if (K1211K) for (let k = 1; k <= 4; k++) rt.after(k, () => {
        if (rt.flags !== F || F.ending || rt.over || F.step !== 3 || !rt.army.groups.includes(g)) return;
        put(rt.army.spawn(g, dress([{ type: 'ashigaru', n: k === 4 ? 2 : 3, o: { spear: 'su' } }], MORI)));
      });
      g.noRout = true;   // 10/31 採点：二十五秒の画面で敵が逃げて乱戦が薄い。乗り込みの先手は討たれるまで斬り合う。
      F.openingBoard = g;
      // 艫の味方も、舷を越えた敵には槍を合わせる（持ち場は離れない）。
      F.stern.aggro = 6;
      for (const z of [8.6, 10.4, 12.2]) grapple(rt, DECK.x0 + 0.2, z);
    };
    yield 1; rt.world.setTime('day');
    batchFleet(rt);
    rt.setPhase('brief'); rt.objProgress('main', '');
    rt.obj('main', HI(rt) ? '西の大筒で鉄砲衆を率いよ' : '西の大筒で敵船を迎えよ', 'main');
    yield 1; rt.banner('九鬼の大船、囲まれる', '毛利の船団が木津川口へ寄せる');
    rt.say('九鬼嘉隆', maeKatta(rt, 'shigisan') ? `信貴山の次は海じゃ。${nm(rt)}、西の大筒につけ！　この船を守れ！` : `${nm(rt)}、西の大筒につけ！　この船を守れ！`, 4);   // 01/01 K1832 ④：前の戦に勝った人にだけ中身を替える（数・出る時は同じ・?k1832m=0 で前）
    // kaito 11/1 の紙：信長を必ず出す。九月晦日、堺の浦で大船を見た信長の下知を、開戦の芯として聞かせる。
    // 11/4 p100：信長はこの海にいない（九月晦日に堺の浦で大船を見た）。その場の声にせず、九鬼が上様の下知として伝える。
    // 再開や段替わりの後に、以前の開戦の知らせを混ぜない。
    const openingOn = () => rt.flags === F && F.step === 0 && !F.ending && !rt.over && rt.player.u.alive;
    yield 1; rt.after(9, () => { if (openingOn()) rt.say('九鬼嘉隆', '上様の命じゃ。毛利の兵糧船を大坂へ通すな！', 5); });
    rt.after(15, () => { if (openingOn()) rt.say('物見', '敵の小早じゃ！　焙烙が来るぞ！', 3); });
    yield 1; rt.after(5, () => { if (openingOn()) rt.say('物見', '沖一面に敵船じゃ！　艫にも小舟が来るぞ！', 3); });
    rt.marker('g1', F.guns[1].post, '西の大筒へ', { h: 2, guidePriority: 150, guideAlways: true, hideNear: 2.6, hideOnArrival: true,
      routeDistance: () => deckRouteDistance(rt.player.u, F.guns[1].post) });
    // 入口の守りと大将の救援を分ける。大将が脇へ退いたら、その持ち場へ案内する。
    yield 1; rt.marker('kuki', () => F.roofDanger ? F.roofPost : F.kukiU.pos, () => F.kukiDanger ? rescuePlace(rt) : '九鬼嘉隆', {
      noGuide: true, guidePriority: 250, guideAlways: true,
      routeDistance: () => deckRouteDistance(rt.player.u, F.roofDanger ? F.roofPost : F.kukiU.pos),
    });
    yield 1; KZ_OPEN.install(rt, this.kzCtx(rt));   // 開幕の段（kizugawa/kaimaku.js）：約2分40秒で①へ
  },
  kzCtx(rt) {
    const self = this;
    return {
      dist: (u, q) => deckRouteDistance(u, q),
      btnR: KZ_BTN_R,   // 打つ釦の出る幅（kizugawa/hyorobune.js）
      lose: (r, line) => self.lose(r, line),   // K1226KZHY：兵糧船の段で本人が何もしなかった負け（kizugawa/hyorobune.js）
      surge: (r) => self.surge(r),
      launchSupply: (r) => { const b = self.launchSupply(r); if (b) b.bornAt = r.t; return b; },
      rear: (r, from, prefer) => self.launch(r, from, prefer, true),   // 11/18 持ち主：荷船の守りの小早（hyorobune.js）
      raid: (r, from, prefer) => self.launch(r, from, prefer, true, true),   // ①の抜け駆けの小早（kizugawa/hougeki.js）
      gunMark: (r) => { const F = r.flags; r.marker('g1', F.guns[1].post, '西の大筒へ', { h: 2, guidePriority: 150, guideAlways: true, hideNear: 2.6, hideOnArrival: true, routeDistance: () => deckRouteDistance(r.player.u, F.guns[1].post) }); },
      armCannons: (r) => {
        const F = r.flags;
        for (let i = 0; i < 3; i++) {
          const c = F.guns[i], post = c.post;
          r.marker('g' + i, post, () => cannonLabel(r, c), { h: 2, guideNearest: true, guidePriority: () => cannonPriority(r, c), hideNear: 2.6, hideOnArrival: true, routeDistance: () => deckRouteDistance(r.player.u, post) });
          r.addInteract('g' + i, { x: c.x + 1.6, z: c.z }, '大筒を撃つ', () => self.fire(r, i), { r: 2.6, hold: KZ_HOLD });
          c.interact = r.interacts[r.interacts.length - 1]; c.cd = Math.min(c.cd || 0, r.t);
        }
      },
    };
  },

  // 小早を一艘出す（南西から、甲板の西と南の縁へ向かう）
  launch(rt, from, prefer = null, rear = false, raid = false) {
    const F = rt.flags;
    // 一番近い小早から寄せる。遠い配列順では最初の接舷が遅れる。
    let m = null, nearest = Infinity;
    // 11/18 持ち主：①の抜け駆けの小早は沖の控え（六艘目ごと）から出し、乗り口の段の小早を減らさない。
    //   荷船二艘と殿・守りの分の三艘は残す。
    if (raid) {
      const spare = F.far.filter((ship, i) => i && i % 6 === 0 && i < 36 && !ship.userData.departed);
      if (spare.length > 3) for (const ship of spare) {
        const d = Math.hypot(ship.position.x - DECK.x0, ship.position.z);
        if (d < nearest) { nearest = d; m = ship; }
      }
    }
    if (!m) for (let i = 0; i < F.far.length; i++) {
      const ship = F.far[i];
      // 殿・荷船の守り（rear）は、大将船の段で使い残した控えの小早（flagGuard）も出せる。
      if (i % 6 === 0 && i < 36 || ship.userData.departed || ship.userData.flagGuard && F.step !== 4 && !rear) continue;
      const d = Math.hypot(ship.position.x - DECK.x0, ship.position.z);
      if (d < nearest) { nearest = d; m = ship; }
    }
    // 11/18 クラウド持ち主（act bot POSLOG：手前の三十六艘を279秒で使い切り、③の376〜540秒は甲板に敵0のまま二分半待った）：
    //   乗り口の段で手前の小早が尽きたら、沖の船団（F.mass）の一番近い小早を一艘ずつ呼び寄せる（関船は動かさない。同時の数・総数の縛りは同じ）。
    // 11/19 クラウド持ち主（描かずの probe：⑤の荷船の守りの小早は、控えが荷船の分しか残らず一度も出ていなかった＝段5の討ち取り0〜1の訳）：
    //   殿・守りの一艘（rear）も、控えが尽きたら退く船団の小早を一艘呼び戻す。
    // 大筒の段でも手前の小早を使い切ると命中の相手が消え、次の段へ進めない。
    // 沖の小早を同じ人数・乗り口の上限で呼び、関船と大将船は残す。
    if (!m && (F.step === 1 || F.step === 3 || rear && F.step >= 5) && !F.ending && F.mass) {
      let k = -1; nearest = Infinity;
      for (let i = 0; i < F.mass.length; i++) {
        const ship = F.mass[i];
        if (ship.userData.sekibune) continue;
        const d = Math.hypot(ship.position.x - DECK.x0, ship.position.z);
        if (d < nearest) { nearest = d; k = i; }
      }
      if (k >= 0) { m = F.mass[k]; F.massPick = k; }
    }
    // 殿の一艘は、乗り口の段で小早を出し尽くしていたら、荷船の控え（六艘目ごと）から一艘借りる。荷船の二艘分は残す。
    // 12/25 18:50 UTC クラウド 第二次木津川口の一時間の持ち主（act bot --mobile 描かず 1828：逆寄せ「取って返す村上の小早を討て」が 655秒に出て十五秒後の 670秒に
    //   一艘も来ず締まった＝戦 700秒で十二分を割った。1832 の写し（二秒半ごと）で逆寄せの間は手前の控え far0・沖の船団の小早 3〜5・荷船の控え 1＝控えが尽きると
    //   荷船の二艘分を残す縛り（spare>2）で残りの一艘も出せない）：兵糧船はもう出し終えた逆寄せの間は、荷船の控えの残り一艘からも出す（舟・人数・強さは同じ）。?k1225kzs=0 で前
    if (rear && !m) {
      const spare = F.far.filter((ship, i) => i && i % 6 === 0 && i < 36 && !ship.userData.departed);
      if (spare.length > (K1225KZS && F.kzGy && !F.kzGy.done ? 0 : 2)) for (const ship of spare) {
        const d = Math.hypot(ship.position.x - DECK.x0, ship.position.z);
        if (d < nearest) { nearest = d; m = ship; }
      }
    }
    if (!m || F.ending || !rear && (F.step > 4 || F.bigSunk)) return null;
    // 11/21 クラウド持ち主（描かずの probe：本物が 1956 人＝供の大船 414・沖の船団 1496。11/19 army-05 の「天王寺レベルの軍勢」で乗員を増やした後、
    //   この上限で乗り込みの小早が一艘も出ず、①の抜け駆けも③の新手も来なかった＝act bot 討ち取り 30前後→5）：沖に留まる大軍の乗員（u.kzHost）も数えない
    let real = 0; for (const u of rt.army.units) if (u.alive && !u.picket && !u.kzHost) real++;   // 沖の二線の舟の乗員も数えない（乗り移りを止めない）
    // 荷駄船二艘と大将船の乗員二十四人分を先に空け、総数二百人以内に保つ。
    if (real + 8 > 176) return null;
    let dockZ = null;
    for (const z of (from === 's' ? [0] : prefer !== null ? [prefer, ...[-8, 0, 8].filter((v) => v !== prefer)] : [-8, 0, 8])) {
      // 抜け駆けは、間合いで待つ舟（hold）を乗り口の数に入れない（待つ舟は乗り口へ着いていない）。
      if (!F.boats.some((b) => b.alive && !b.damageStage && !b.withdrawing && !b.big && !b.supply && !b.ranged && !(raid && b.hold) && b.from === from && (from === 's' || b.exit.z === z))) { dockZ = z; break; }
    }
    if (dockZ === null) return null;
    if (F.massPick != null) { if (F.mass[F.massPick] === m) F.mass.splice(F.massPick, 1); F.massPick = null; }
    m.userData.departed = true;
    const s = { x: m.position.x, z: m.position.z };
    const t = from === 's' ? { x: SOUTH_X, z: DECK.z1 + 6 } : { x: DECK.x0 - 6, z: dockZ };
    // 霧の際より遠くへ退いた舟は、霧の際（百十m）から漕ぎ戻らせる（荷船と同じ扱い・着くまで二十秒ほど）。
    if (rear && F.step >= 5) { const dx = s.x - t.x, dz = s.z - t.z, d = Math.hypot(dx, dz); if (d > 110) { s.x = t.x + dx / d * 110; s.z = t.z + dz / d * 110; m.position.set(s.x, m.position.y, s.z); } }
    const exit = { x: from === 's' ? t.x : DECK.x0 + 0.7, z: from === 's' ? DECK.z1 - 0.7 : t.z };
    const landing = from === 's' ? exit : { x: -3.5, z: exit.z + 1.4 };
    const b = { m, x: s.x, z: s.z, t, exit, landing, alive: true, landed: false, from, sp: 3.5, deckY: 0.65, remaining: 10, nextBoard: 0, approach: from === 's' ? { x: -25, z: 24 } : null };
    if (b.approach) { b.dock = t; b.t = b.approach; }
    // 12/23 13:10 クラウド 木津川口の一時間の持ち主（描かずの三秒ごとの写し 1302：沖の船団から呼んだ西の乗り口の小早が大船の東（11,−4）から真っすぐ西へ漕ぎ、
    //   大船の舷に押し返されて二百秒そこに留まった＝乗り口をふさいで兵糧船の段の護衛が出ず、乗員八人も上がらなかった）：大船より東から出る西の小早は、
    //   北か南の沖を回る一つ目の行き先を置く（舟の数・人数・速さは同じ）。?k1223kzw=0 で前
    else if (K1223KZW && from === 'w' && s.x > DECK.x0 - 6) {
      b.approach = { x: DECK.x0 - 16, z: (s.z < 0 ? DECK.z0 : DECK.z1) + (s.z < 0 ? -20 : 20) };
      b.dock = t; b.t = b.approach;
    }
    // 11/6 fixc0504（kaito 二2・三1・critic60）：①②の間は乗り口へ着けない。大筒の届く間合い（十数m）で漕ぎ寄せて止まり、
    //   焙烙を投げる。乗り移りは③（board）から。信長公記の「敵を十分に引き付けて」の順に合わせる。
    if (F.step < 3 && !rear) {   // 抜け駆けの小早（rear）は①でも乗り口へ着ける（kizugawa/hougeki.js）
      b.hold = b.approach ? b.dock : b.t;
      const off = from === 's' ? { x: SOUTH_X + 5, z: DECK.z1 + 15 } : { x: DECK.x0 - 15, z: dockZ * 1.5 };
      if (b.approach) b.dock = off; else b.t = off;
    }
    b.m.rotation.y = Math.atan2(b.t.x - b.x, b.t.z - b.z);
    shipCrew(rt, b, 1, 8); F.small.push(b.group); F.seaShips.push(b);
    // 10/31 一斉に寄せて本人を狙う分、一人の刃は浅くする（人数で押す）。
    if (b.group) b.group.dmgMult = F.step === 4 ? 0.3 : 0.7;
    // 12/25 22:50 UTC クラウド 木津川口の一時間の持ち主（K1497・act bot 2232「ちょっと簡単すぎるかも。もっと強い奴と斬り合いたい」・討40・受けた傷 侍16 足軽1＝刃の傷が鉄砲29 より軽い）：
    //   ③の乗り口と⑤⑥の退きの段で甲板へ上がる乗り手の刃を 0.7→0.85 にする（①の抜け駆け・④の大将船の間は前のまま）。人数・舟の数・描く数は同じ（重さを増やさない）。?k1225kzy=0 で前
    if (K1225KZY && b.group && !raid && (F.step === 3 || F.step >= 5)) b.group.dmgMult = 0.85;
    // 11/18 持ち主（act bot「段5で討ち取り0」）：退く船団の殿の一艘。速く漕ぎ寄せ、大船の崩れでひるまない。
    if (rear) { b.rear = true; b.sp = 6; b.remaining = 8; if (b.group) b.group.flagshipHeard = true; }
    if (rear && K1224KZR && b.group) {
      const lead = b.group.units.find((u) => u.type === 'samurai');
      if (lead) { lead.maxHp *= 2; lead.hp = lead.maxHp; lead.dmg /= (b.group.dmgMult || 1); lead.kzRearLead = true; kzNamedLead(F, lead); }
    }
    // 12/25 K1225KZB（act bot 0029「簡単すぎるかも。もっと強い奴と斬り合いたい」・段3 の討ち 3〜7）：③の乗り口の段の初めの二艘も、
    //   侍の一人を組頭にして命二倍・刃は常の重さにする（⑤の殿の K1224KZR と同じ手。人数・舟の数・描く数は同じ＝重さを増やさない）。?k1225kzb=0 で前
    // 12/25 K1225KZD（act bot 0531「ちょっと簡単すぎるかも。もっと強い奴と斬り合いたい」・受けた傷 侍26・足軽9＝刃の傷が鉄砲187 の六分の一）：
    //   組頭を③の初めの四艘へ広げ、⑤⑥（退きと兵糧船）の殿でない舟も初めの二艘に組頭を立てる。人数・舟の数・描く数は同じ（重さを増やさない）。?k1225kzd=0 で前
    else if (K1225KZB && !rear && !raid && b.group && (F.step === 3 && (F.kzB3n = (F.kzB3n || 0) + 1) <= (K1225KZD ? 4 : 2) || K1225KZD && F.step >= 5 && (F.kzB5n = (F.kzB5n || 0) + 1) <= 2)) {
      const lead = b.group.units.find((u) => u.type === 'samurai');
      if (lead) { lead.maxHp *= 2; lead.hp = lead.maxHp; lead.dmg /= (b.group.dmgMult || 1); lead.kzRearLead = true; kzNamedLead(F, lead); }
    }
    // ①の抜け駆けの組は、二三人討たれただけで舟ごと崩れて逃げない（本人の前で斬り合う間を残す）。
    if (raid && b.group) { b.group.noRout = true; b.group.kzRaid = true; }
    if (raid) b.raid = true;   // 12/19 ②の初めに退かせる抜け駆けの舟（fires の K1219KZW）
    F.boats.push(b);
    return b;
  },

  // 毛利の荷駄船（石山本願寺へ兵糧を運ぶ）：西から来て、織田船団の脇を通り東（石山の方）へ抜けようとする
  launchSupply(rt) {
    const F = rt.flags;
    // ⑤の兵糧船の段で、近い関船から二艘を寄せる。
    let m = null, nearest = Infinity;
    for (let i = 6; i < 36; i += 6) {
      const ship = F.far[i];
      if (ship.userData.departed) continue;
      const d = Math.hypot(ship.position.x + 70, ship.position.z);
      if (d < nearest) { nearest = d; m = ship; }
    }
    if (!m || F.ending) return null;
    m.userData.departed = true;
    if (!SUPPLY_BALE) { SUPPLY_BALE = new THREE.CylinderGeometry(0.5, 0.5, 1.1, 8); SUPPLY_MAT = new THREE.MeshStandardMaterial({ color: 0xc9a66b, roughness: 0.9 }); }
    for (let i = 0; i < 3; i++) { const tw = new THREE.Mesh(SUPPLY_BALE, SUPPLY_MAT); tw.rotation.z = Math.PI / 2; tw.position.set(-0.7 + i * 0.7, 0.9, -1.5 + i * 1.4); m.add(tw); }
    const s = { x: m.position.x, z: m.position.z };
    const t = { x: -70, z: 0 };
    // 11/18 クラウド持ち主（act bot POSLOG：控えの関船が退く船団と共に三百五十m 先まで下がっていて、荷船が射程へ来るまで本人は大筒の前で百秒立つだけだった）：
    //   川口から百四十m より遠い関船は、南西の沖（船団の弧の側）百四十m（霧の際）から出す。
    // 11/29 05:40 UTC クラウド 木津川口の持ち主（K582 流れ）：百四十m から出すと、荷船が大筒の届く九十五m へ入るまで本人は三十五秒立つだけだった
    //   （release_gate --mobile の止まり 457・484秒・段6）。霞（360m）の内の百五m から出す（船の数・速さ・道は変えない）。
    { const d = Math.hypot(s.x - t.x, s.z - t.z), R = 105; if (d > R) { const k = (F.kzSupplyN = (F.kzSupplyN || 0) + 1); s.x = t.x - R * (k > 1 ? 0.45 : 0.63); s.z = t.z + R * (k > 1 ? 0.89 : 0.77); } }
    m.position.set(s.x, 0, s.z);
    rt.scene.add(m);
    // 川口へ直進すると九鬼の船腹に突き当たる。南の舷の外を回ってから東へ抜ける。
    const b = { m, x: s.x, z: s.z, t, alive: true, landed: false, supply: true, bornAt: rt.t, deckY: 1.3, sp: 3.2, approach: t, dock: { x: -35, z: 40 },
      supplyRoute: [{ x: 35, z: 40 }, { x: 230, z: -35 }], supplyRouteIndex: 0 };
    shipCrew(rt, b, 1, 8); F.seaShips.push(b);
    F.boats.push(b);
    return b;
  },

  // ① 大筒を撃つ
  cannons(rt) {
    const F = rt.flags;
    if (F.ending || rt.over || !rt.player.u.alive || F.step >= 1) return;
    F.step = 1; F.stepT = rt.t; F.cannonPost = F.guns[1];
    // 舳先の見張りを飛ばしても、古い行き先を大筒の案内へ残さない。
    rt.unmark('kzbow');
    rt.setPhase('cannon'); rt.objProgress('main', '');
    // 大将の場所は残し、危ない時だけ持ち場への案内に切り替える。
    sfx('horagai', 0.9);
    // 11/28 クラウド 木津川口の持ち主（K673 評価の紙「見せ場の札が9個で多い。主役4〜6個と補助に分ける」）：毛利の船団と鉤縄は補助＝札でなく物見の一声にする。
    rt.say('物見', '南西の敵船が両側へ回り込むぞ！', 3);
    rt.obj('main', HI(rt) ? '鉄砲衆を率い、西の大筒で敵船を撃て' : '西の大筒で敵船を撃て', 'main');
    rt.obj('supply', '兵糧船を大坂へ通すな', 'side');
    for (let i = 0; i < 3; i++) {
      const c = F.guns[i];
      const post = c.post;
      rt.marker('g' + i, post, () => cannonLabel(rt, c), { h: 2, guideNearest: true, guidePriority: () => cannonPriority(rt, c), hideNear: 2.6, hideOnArrival: true,
        routeDistance: () => deckRouteDistance(rt.player.u, post) });
      rt.addInteract('g' + i, { x: c.x + 1.6, z: c.z }, '大筒を撃つ', () => this.fire(rt, i), { r: 2.6, hold: KZ_HOLD });
      c.interact = rt.interacts[rt.interacts.length - 1];
    }
    // 10/31 小早を一艘ずつ順に寄せず、空いた乗り口へ一斉に寄せる（船団で押し寄せる）。
    this.surge(rt);
    rt.say('大筒の者', '西から小早じゃ！　引き付けて撃て！', 4);
    F.nextBoat = rt.t + 42;
    // 荷船は⑤で二艘を寄せる。①にも出すと四艘になり、小早を撃つ前に
    // 荷船への命中だけで①が済み、消火中にも目標外の船が大坂へ抜けてしまう。
  },
  // 舵に立つ間の左右の押しは舵だけに回し、足は動かさない（player.js）。前は左右で本人が横へ歩いて振り向き、
  //   左から右へ切り返した時に視点が 2m 跳んで帆が目の前に被った（11/14 iMac九・874×402 の連番で見た）
  helmHold(rt) { return onHelm(rt); },
  aimHold(rt, ix, iz, dt) { return aimHold(rt, ix, iz, dt); },
  // 12/26 kaito（自分で大砲を撃つ）：狙いの間は筒の後ろ上から、筒先・弧・狙いの輪が一目で見える構図（なめらかに寄せる）
  aimCamera(rt, camera, dt) {
    const F = rt.flags, A = KZ_AIM && (F.kzAim || (F.kzWatch && rt.t < F.kzWatch.until && F.kzWatch));
    if (!A) { F.kzCam = null; return false; }
    const g = F.guns[A.i], dx = A.x - g.x, dz = A.z - g.z, d = Math.hypot(dx, dz) || 1;
    const C = F.kzCam || (F.kzCam = { p: camera.position.clone(), l: new THREE.Vector3(g.x, DECK.y, g.z) });
    const k = dt >= 0.5 ? 1 : 1 - Math.exp(-dt * 6);
    // 筒の後ろ四・五m・高く（遠い的ほど高く引く）から、狙いの輪の少し手前を見る＝筒先・弧・輪・的の船が一つの画に入る
    C.p.lerp(_kzV.set(g.x - dx / d * 4.5, DECK.y + 6 + d * 0.08, g.z - dz / d * 4.5), k);
    C.l.lerp(_kzV.set(g.x + dx * 2.4, 0, g.z + dz * 2.4), k);
    camera.position.copy(C.p); camera.lookAt(C.l);
    return true;
  },
  fire(rt, i, playerShot = true) {
    const F = rt.flags;
    const c = F.guns[i];
    if (!KZ_ANY && (F.step === 2 || F.step === 3)) { rt.bark('今は甲板の持ち場を守れ'); return; }
    if (F.ending || rt.over || !rt.player.u.alive || (KZ_ANY ? !kzBtnOn(F) : F.step !== 1 && F.step !== 4 && F.step !== 6) || F.kzYoin) return;
    if (KZ_AIM && playerShot) { aimPress(rt, i, cannonTarget(F, c), (at) => this.aimedShot(rt, i, at)); return; }
    if (rt.t < c.cd) { rt.bark('玉込め中'); return; }
    // 狙い札と同じ射界で、近い船から狙う。
    const best = cannonTarget(F, c);
    let bd;
    if (!best) { rt.bark(F.step === 4 ? '西の大筒で、大将船の横腹を狙え' : '敵船が筒先へ来たら狙え'); return; }
    bd = Math.hypot(best.x - c.x, best.z - c.z);
    // 長押しの間に船が向きを変えたり、甲板へ敵が来たりした時は弾を使わない。
    if (!cannonReady(rt, c, playerShot)) {
      rt.bark(F.cannonGuard || F.kukiDanger ? '先に甲板の敵を押し返せ' : bd > KZ_RANGE ? 'まだ遠い。近寄る船を狙え' : '船の横腹を狙え');
      return;
    }
    // 撃てない時の空押しを、本人が砲撃した働きに数えない。
    if (playerShot && (F.step === 1 || F.step === 4)) F['pf' + F.step] = true;
    const word = aimWord(best, c);
    if (noticeReady(rt, word, 45)) rt.say('大筒の者', word, 2.5);   // 11/6 fixc0504：①の間に同じ「船首が近いぞ」が五回出た
    c.cd = rt.t + (playerShot ? KZ_RELOAD : 30);
    // 玉込め中も操作札を保ち、押した時に待つ理由を伝える。
    if (rt.missionGuide) rt.missionGuide.scan = 0;
    rt.army.play('volley', { x: c.x, z: c.z }, 1.6);
    rt.army.smoke(c.x - 2, DECK.y + 1.2, c.z, -1, 0, 0.4);
    // 命中も限られる：遠いほど外れやすい（大きな弾は狙いを付け直しにくい）
    bd = Math.hypot(best.x - c.x, best.z - c.z);
    cannonBall(rt, c, best);
    const missChance = bd <= (K1213KZ && playerShot ? 65 : 40) && (broadside(best, c) >= 0.4 || K1213KZ && playerShot && !best.big) ? 0 : Math.max(0.05, Math.min(0.55, (bd - 15) / 110 + (1 - broadside(best, c)) * 0.1));
    const kzMiss = Math.random() < missChance;
    if (playerShot) uttaCannon(rt, c, DECK.y + 1.2, kzMiss ? { x: best.x + 5, z: best.z + 4 } : best, 0.6, kzMiss ? null : best);   // K1889：玉の着く所をアップで見せる
    if (kzMiss) {
      F.cannonSplash.at = rt.t;
      F.cannonSplash.mesh.position.set(best.x + 5, 0.5, best.z + 4);
      rt.bark('外れた！　近くの敵船の横腹を狙え');
      return;
    }
    rt.after(0.6, () => {
      // 別の大筒が先に崩した船を二度数えず、沈み始めた時刻も戻さない。
      if (rt.flags !== F || !rt.player.u.alive || !best.alive || best.damageStage || F.ending || rt.over) return;
      this.cannonHit(rt, best, playerShot, c);
    });
  },

  // 大筒の玉が船に当たった（自動の狙いと、本人が狙って撃った玉の両方が通る）
  cannonHit(rt, best, playerShot, c) {
    const F = rt.flags;
      F.cannonHits++;
      // 大将船への命中を合図に、ほかの大船も一斉に放つ。
      if (best.big) { this.breakFlagship(rt, playerShot); return; }
      best.hitByPlayer = playerShot; best.damageStage = 1; best.hitAt = rt.t; best.leak = true; best.rudderLost = true;
      if (best.supply) {
        rt.army.smoke(best.x, 1, best.z, 0, 0, 3);
        rt.army.play('wood', { x: best.x, z: best.z }, 1.2);
        best.stopping = true;
        rt.bark('兵糧船に命中！　止まるまで見届けよ', true);
        return;
      }
      rt.army.smoke(best.x, 1, best.z, 0, 0, 3);
      rt.army.play('wood', { x: best.x, z: best.z }, 1.2);
      // 11/8 kaito（大筒の弾が当たった船が潰れる・壊れる・沈むのを見せる）：板の破片と水柱を上げ、舷が割れて傾き、すぐ沈み始める
      rt.army.burst(best.x, 1.4, best.z, 18, 'dust', 1, 0, 0, true, 2.2);
      rt.army.flash?.(best.x, 1.2, best.z, 1.6);
      if (F.cannonSplash) { F.cannonSplash.at = rt.t; F.cannonSplash.mesh.position.set(best.x + 1.5, 0.5, best.z); }
      best.smashed = true;
      best.stopped = true;
      smashDebris(rt, best, c);
      sinkCrew(rt, best, kzSwimSpawn);   // 12/26：沈む小早の乗り手を敵の数から引き、落ちた兵を泳がせる（?try=1 の裏）
      F.sunk++;
      if (F.sunk === 1) rt.say('九鬼嘉隆', '小早を止めた！　手薄な船べりを固めよ！', 3);
      // 大筒衆の援護も同じ命中・沈没を通すが、主人公の手柄には足さない。
      if (playerShot) {
        F.playerSunk = (F.playerSunk || 0) + 1;
        rt.award((t) => { t.special = { label: '大筒で小早を打ち払った', pts: 3 * Math.min(6, F.playerSunk) }; }, noticeReady(rt, '小早を打ち払った') ? '小早を打ち払った' : null);
      }
      if (F.step === 1) rt.objProgress('main', '小舟を打ち払った。次の船を迎えよ');
  },

  // 12/26 kaito：本人が狙いの輪に撃った玉。落ちた所に船があれば当たる。無ければ（外れ・船が動いた）その海に水柱
  aimedShot(rt, i, at) {
    const F = rt.flags, c = F.guns[i];
    if (F.ending || rt.over || !rt.player.u.alive) return;
    if (F.step === 1 || F.step === 4) F['pf' + F.step] = true;
    c.cd = rt.t + AIM_RELOAD;
    if (rt.missionGuide) rt.missionGuide.scan = 0;
    rt.army.play('volley', { x: c.x, z: c.z }, 1.8);
    rt.army.smoke(c.x - 2, DECK.y + 1.2, c.z, -1, 0, 0.6);
    rt.army.flash?.(c.x - 2.2, DECK.y + 1.1, c.z, 1.6);
    if (rt.player) rt.player.shake = Math.max(rt.player.shake || 0, 0.7);   // 撃った手応え（揺れ）。「動きを減らす」では視点の側で止まる
    c.kick = rt.t;
    const d = Math.hypot(at.x - c.x, at.z - c.z), T = flightTime(d);
    cannonBall(rt, c, at, T);
    uttaCannon(rt, c, DECK.y + 1.2, at, T);   // K1889：玉の着く所をアップで見せる
    F.kzWatch = { i, x: at.x, z: at.z, until: rt.t + T + 2.8 };   // 撃った後も玉が落ちて船が崩れるまで、同じ構図で見せる
    rt.after(T, () => {
      if (rt.flags !== F || F.ending || rt.over) return;
      const b = boatAt(F.boats, at.x, at.z);
      const sinkable = b && (!b.big || F.step === 4 && !F.bigSunk) && !(b.landed && !b.big && !b.supply);
      if (!sinkable) {
        F.cannonSplash.at = rt.t - 0.5;   // 落ちた時から水柱が立つ（見せる間は 0.5〜1.5 秒）
        F.cannonSplash.mesh.position.set(at.x, 0.5, at.z);
        rt.army.play('wade', { x: at.x, z: at.z }, 1.4);
        if (b && b.big) { rt.army.smoke(b.x, 2, b.z, 0, 0, 2); if (noticeReady(rt, 'kzaim-big', 20)) rt.bark('大将船に当たった！　だが一発では沈まぬ'); }
        else if (noticeReady(rt, 'kzaim-miss', 12)) rt.bark('外れた！　船の行く先を狙え');
        return;
      }
      uttaCannonHit(rt, b);   // K1889
      if (b.big) { F.cannonHits++; this.breakFlagship(rt, true); return; }
      F.kzAimHit = (F.kzAimHit || 0) + 1;
      this.cannonHit(rt, b, true, c);
      // 当たった小早は燃えて傾き、沈む（燃える船は同時に二艘まで）
      if (!b.supply && (F.kzBurning || 0) < 2) { b.kzFire = rt.world.addFire(b.x, b.z, { h: 1.3 - (rt.world.heightAt?.(b.x, b.z) ?? 0), size: 2.4 }); F.kzBurning = (F.kzBurning || 0) + 1; }
    });
  },

  // ② 焙烙火矢の火を消す
  fires(rt) {
    const F = rt.flags;
    if (F.step >= 2) return;
    F.step = 2; F.stepT = rt.t; F.firePk0 = F.pk || 0;
    // 12/19 10:50 UTC クラウド 木津川口の一時間の持ち主（抜け駆け六艘 ?k1219kzr の後 act bot --mobile 描かず 九本で達成三・倒れ六＝③④⑤で倒れた。
    //   前の三艘に戻すと三本とも達成。POSLOG：①の終わりに本人の二十五m 内に抜け駆けの組が十五〜二十人、崩れない（noRout）まま②③へ持ち越し、③の乗り移りと舟の鉄砲が重なった）：
    //   ②の火の段に入ったら、抜け駆けの舟は乗り移りを止めて引き揚げ、甲板に残る抜け駆けの兵も舟へ戻らせる（消さず、歩いて板を渡る姿を残す）。?k1219kzw=0 で前
    if (!/[?&]k1219kzw=0(&|$)/.test(globalThis.location?.search || '')) for (const b of F.boats) if (b.raid && b.alive && !b.big) {
      b.remaining = 0; b.withdrawing = true;
      const g = b.group; if (!g) continue;
      g.reserveCount = 0; g.noRout = false; g.order = 'retreat'; g.focus = null; g.dest = b.landing;
      for (const u of g.units) if (u.alive && !u.gone && !u.shipBoat) { u.fleeing = true; u.target = null; u.atk = null; u.swing = null; u.bind = null; u.aiT = 0; }
    }
    rt.setPhase('fire'); rt.objProgress('main', '');
    for (let i = 0; i < 3; i++) { rt.unmark('g' + i); rt.uninteract('g' + i); }
    kzMark(rt, 'main', (F.playerSunk || 0) >= 1 || (F.pk || 0) >= 1);   // K1225KZX
    rt.banner('甲板に火', '焙烙が甲板で割れ、火が広がる');
    rt.obj('main', '水桶を取り、甲板の火を消せ', 'main');
    // 鉄装甲は断定せず、目の前の甲板の火を消す声にする（第二次木津川口の戦いの要件書）。
    rt.after(3.5, () => { if (F.step === 2 && !F.ending && !rt.over && rt.player.u.alive) rt.say('水夫', '甲板に火じゃ！　水桶を回せ！', 3.5); });
    F.water = false;
    for (let i = 0; i < 4; i++) {
      const q = WATER[i];
      rt.marker('water' + i, q, '水桶', { guidePriority: () => F.water ? -200 : 150, guideNearest: true, alwaysDistance: true, guideAlways: true });
      rt.addInteract('water' + i, q, '水桶を取る', () => { if (F.step === 2 && !F.ending && !rt.over && rt.player.u.alive && !F.water) { F.water = true; fireTask(rt); rt.bark('甲板の火に水を掛けよ'); } }, { r: 2.2, hold: 1, prio: K0102KZW ? 2 : 0 });
    }
    rt.say('九鬼嘉隆', '屋形へ火を回すな！', 4);
    battleEvent(rt, EVENT_FIRE_START, { x: -2, z: -8 }, null, 1, true, '甲板に火が上がった');
    F.fl = [{ x: -2, z: -8 }, { x: 2, z: -2 }, { x: -3.8, z: 7 }].map((q, i) => {
      const h = F.houroku[i]; h.start = rt.t;
      const source = F.boats.find((b) => b.alive && b.landed && !b.big && !b.supply && !b.ranged);
      h.fromX = source?.x ?? DECK.x0 - 6; h.fromZ = source?.z ?? q.z;
      const fire = { ...q, f: null };
      rt.after(1.2, () => {
        // 途中からの再開で段を作り直した時も、古い消火の段から火を出さない。
        if (rt.flags === F && rt.player.u.alive && F.step === 2 && F.fl[i] === fire && !fire.doused && !F.ending && !rt.over) {
          rt.army.play('houroku', fire, 0.8);
          // 海底の格子の補間値によらず、実際の甲板の上へ置く。
          fire.f = rt.world.addFire(q.x, q.z, { h: DECK.y + 0.3 - rt.world.heightAt(q.x, q.z), size: 2.4 });
        }
      });
      rt.marker('f' + i, q, '火を消す', { h: 2, guidePriority: () => F.water ? 150 : -200, guideNearest: true, alwaysDistance: true, guideAlways: true });
      rt.addInteract('f' + i, q, '水を掛けて火を消す', () => this.douse(rt, i), { r: 2.8, hold: 1.6, prio: K0102KZW ? 2 : 0 });
      return fire;
    });
    fireTask(rt);
  },
  douse(rt, i) {
    const F = rt.flags;
    if (F.ending || rt.over || !rt.player.u.alive || F.step !== 2 || !F.fl[i] || F.fl[i].doused || rt.t - F.houroku[i].start < 1.2) return;
    if (!F.water) { rt.bark('船べりの水桶を取れ'); return; }
    F.water = false;
    F.fl[i].doused = true;
    F.bucketPourAt = rt.t; F.bucketPourTarget = F.fl[i];
    F.houroku[i].dousedAt = rt.t;
    rt.uninteract('f' + i); rt.unmark('f' + i);
    rt.world.removeFire(F.fl[i].f);
    rt.army.play('douse', F.fl[i], 0.8);
    F.doused++;
    F.playerDoused = (F.playerDoused || 0) + 1;
    if (F.doused < 3) fireTask(rt);
    rt.award((t) => { if (!t.side.includes('焙烙の火を消した')) t.side.push('焙烙の火を消した'); }, '火を消した');
    rt.objProgress('main', F.doused < 3 ? '水桶で甲板に残る火を消せ' : '火は消えた。南の船べりを守れ');
    if (F.doused >= 3) this.board(rt);
  },

  // 大将の船と思われる大船（主と細かな姿は特定しない）
  launchBig(rt) {
    const F = rt.flags;
    const m = F.far[0];
    if (!m || m.userData.departed) return null;
    m.userData.departed = true;
    const s = { x: m.position.x, z: m.position.z }, t = { x: DECK.x0 - 28, z: 0 };
    // 12/19 クラウド 木津川口の持ち主（act bot --mobile 描かず 三本続けて④で倒れた・probe）：控えの大船（far[0]）は seaKeep の外で、
    //   自船の進み（seaShift）の分だけ毎秒一歩ずつ後ろへずれ、④に入る三百五十秒には四百歩先（霧の外）にいた。大筒の届く所へ来ないまま、
    //   百六十秒の援護の崩しを待つだけの段になり、その間ずっと乗り移る兵と舟の鉄砲に囲まれた。元の置き場（六十歩）より遠ければ、六十歩から漕ぎ寄せる（?kz1219big=0 で前）
    if (KZ1219BIG) { const dx = s.x - t.x, dz = s.z - t.z, d = Math.hypot(dx, dz); if (d > 60) { s.x = t.x + dx / d * 60; s.z = t.z + dz / d * 60; } }
    m.position.set(s.x, 0, s.z);
    rt.scene.add(m);
    const b = { m, x: s.x, z: s.z, t, alive: true, landed: false, from: 'w', big: true, deckY: 1.3 };
    F.boats.push(b);
    shipCrew(rt, b, 1, 8, false, true); F.seaShips.push(b);
    F.big = b; F.bigCommander = b.group.units[0];
    bigShipMarks(m);
    return b;
  },

  // ③ 乗り移ってきた毛利勢
  board(rt) {
    const F = rt.flags;
    if (F.step >= 3) return;
    F.step = 3; F.stepT = rt.t; F.boardRepelledStart = F.deckRepelled; F.boardHeld = 0; F.pk3s = F.pk || 0;   // 12/13 ③の本人の討ち取りの起点（下の K1213KZ3）
    // 消火中は屋形で敗北にしない。その間の危険時間を持ち越し、段替わり直後に負けにしない。
    F.deckLost = 0;
    F.water = false;
    if (F.openingBoardSpawn) { F.openingBoardSpawn(); F.openingBoardSpawn = null; }
    // 間合いで待っていた小早が、いっせいに乗り口へ漕ぎ寄せる（①②の hold を解く）
    for (const b of F.boats) if (b.hold) { if (b.approach) b.dock = b.hold; else b.t = b.hold; b.hold = null; }
    rt.setPhase('board'); rt.objProgress('main', '');
    kzMark(rt, 'main', (F.playerDoused || 0) > 0 || (F.pk || 0) > (F.firePk0 || 0)); rt.unmark('guard');   // K1225KZX
    for (let i = 0; i < 3; i++) { rt.uninteract('f' + i); rt.unmark('f' + i); }
    for (let i = 0; i < 4; i++) { rt.uninteract('water' + i); rt.unmark('water' + i); }
    rt.say('物見', '鉤縄が掛かったぞ！　敵が上がるぞ！', 2.5);
    rt.obj('main', HI(rt) ? '組を率い、南と西の乗り口を守れ' : '南と西の乗り口を守れ', 'main');
    rt.say('九鬼嘉隆', F.playerDoused ? '火は消えたな！　南と西の乗り口を固めよ！' : '水夫が火を食い止めた！　南と西の乗り口を固めよ！', 4);
    rt.marker('guard', () => F.guardPost, () => F.guardWest ? '西の乗り口' : '南の乗り口', {
      guidePriority: 100, hideNear: 3, hideOnArrival: true,
      routeDistance: () => deckRouteDistance(rt.player.u, F.guardPost),
    });
    // 新手は既に沖にいる小早が接舷してから上がる。
    const launched = this.launch(rt, 'w'), incoming = launched || nextBoardingBoat(rt); this.surge(rt, K1212KZV && !!launched);   // 12/12 17:55：今一艘出したら surge は全部ずらす（一コマに二艘作らない）
    if (incoming) {
      rt.army.playFar('sig_kakari', incoming, 0.9);
      rt.after(2.4, () => { if (rt.flags === F && rt.player.u.alive && !F.ending && !rt.over && F.step === 3 && incoming.alive && !incoming.withdrawing && !incoming.damageStage && !incoming.group?.routed) rt.army.playFar('toki', incoming, 0.8); });
    }
  },
  // 空いている乗り口すべてへ、沖の小早を同時に寄せる。
  surge(rt, lead = false) {   // lead：同じコマで既に一艘作った＝一艘目もずらす（12/12 17:55・?k1212kzv=0 で前）
    let n = 0;
    if (!K1212KZSG) {
      for (let i = 0; i < 3; i++) if (this.launch(rt, 'w')) n++;
      if (this.launch(rt, 's')) n++;
      return n;
    }
    // 12/12 14:30 クラウド 木津川口の持ち主（全アカウント最優先の重さ・_f19 描かず iPhone 見なし）：一艘の乗り手八人を作るのに一コマ十三ms（PC）。
    //   四艘を一コマで出すと五十ms を越える。一艘目だけ今出し、残りは〇・一五秒ずつずらして出す（寄せる舟の数・乗り口・人数は同じ。?k1212kzsg=0 で前）
    const F = rt.flags, order = ['w', 'w', 'w', 's'];
    let k = 0;
    for (let i = 0; i < order.length; i++) {
      if (!n && !lead) { if (this.launch(rt, order[i])) n++; continue; }
      const from = order[i];
      rt.after(0.15 * ++k, () => { if (rt.flags === F && !F.ending && !rt.over) this.launch(rt, from); });
    }
    return n;
  },
  // 11/18 クラウド 持ち主（検品 450秒「乗り口の段で甲板に本人ひとり・組4/15」）：乗り口の段で自分の組が半分を切ったら、
  //   屋形の前（船倉の口）から水夫が槍を取って上がり、組へ加わる（四人まで・戦で三度まで）。元の組の死傷は残し、別の組にする。
  topSquad(rt) {
    const F = rt.flags, P = rt.player.u, init = Math.min((RANKS[rt.G.rank] && RANKS[rt.G.rank].squad) || 0, 15);
    if (!init || !P.alive || (F.squadTops || 0) >= 3 || rt.t - (F.squadTopT ?? -99) < 45) return;
    const live = rt.squad.filter((s) => s.alive && !s.fleeing && !s.woundOut && !s.rearWound).length;
    const n = Math.min(4, init - live);
    if (live * 2 > init || n < 2) return;
    F.squadTops = (F.squadTops || 0) + 1; F.squadTopT = rt.t;
    const old = rt.squadGroups.find((q) => q.kind === 'spear') || rt.squadGroups[0];
    const g = rt.army.addGroup({ team: 0, faction: old ? old.faction : 'oda', order: 'follow', formation: 'column', facing: rt.player.yaw || 0, anchor: { x: P.pos.x, z: P.pos.z }, isPlayerSquad: true, dmgMult: old ? old.dmgMult : 1, aggro: 8, spacing: 0.8 });
    g.kind = 'spear'; g.fire = true; g.colW = 3; g.width = 3;
    rt.makeSquadRings(g); rt.squadGroups.push(g);
    const units = rt.army.spawn(g, [{ type: 'ashigaru', n, o: { flag: rt.G.aijirushi || 'ichimonji' } }]);
    units.forEach((u, i) => {
      const q = deckWay(u, { x: -1.6 + i * 1.1, z: 3.6 });
      u.pos.set(q.x, DECK.y, q.z); u.isSub = true; u.kills = 0;
    });
    rt.squad.push(...units);
    if (rt.tracker) rt.tracker.subsInit = (rt.tracker.subsInit || 0) + units.length;
    g.initial = units.length; g.morale = 85; g.anchor = { x: P.pos.x, z: P.pos.z };
    rt.say('九鬼嘉隆', `水夫、槍を取れ！　${nm(rt)}の組に加われ！`, 3);
  },

  // 11/18 クラウド持ち主（act bot POSLOG：自船の鉄砲衆15・艫8・大筒衆3が三百秒でほぼ尽き、後半の甲板が本人と九鬼の数人だけ。
  //   大筒衆が居ないのに大筒が込められる）：九鬼の大船は百人余りが乗る。甲板の鉄砲衆が九人を切ったら、屋形の前（船倉の口）から
  //   鉄砲衆が西の船べりの空いた持ち場へ上がる（一度に四人まで・五十秒に一度・戦で六度まで。本人の六歩内には出さない）。
  crewTop(rt) {
    const F = rt.flags, P = rt.player.u;
    if (K1226TF) kzDeckHold(rt);
    if (!F.teppo || (F.step || 0) < 1 || (F.crewTops || 0) >= (K1226TF ? 16 : 6) || rt.t - (F.crewTopT ?? -99) < (K1226TF ? 20 : 50)) return;
    const full = K1226TF ? 14 : 8;   // 12/28 T12（?k1226tf=1）：八人を切るまで補わないので、後の段の甲板が数人だった。開戦の十五人に近い数を船倉の口から保つ（討たれた分だけ・枠の内）
    const ok = (u) => u.alive && !u.fleeing && !u.woundOut && !u.rearWound && !u.gone;
    const up = (g) => g && !g.routed && g.order !== 'flee' && g.order !== 'retreat';
    // 12/12 重さ（持ち主 kizugawa）：鉄砲衆が足りている間（ほとんどのコマ）は、下の船べり十二か所×全部の兵の当たり探し（一コマ数千の距離）と
    //   配列の作り捨てをせずに帰る。数えるのは同じ条件（ok・up）。足りない時の選び方は前のまま
    let gunN = 0;
    for (const g of [F.teppo, F.crewG]) if (up(g)) for (const u of g.units) if (ok(u)) gunN++;
    if (full - gunN < 2) return;
    const guns = [F.teppo, F.crewG].filter(up).flatMap((g) => g.units.filter(ok));
    // 船べりの列は本人から六歩より遠い空いた持ち場だけ（目の前に湧かせない）
    const busy = (q) => rt.army.units.some((u) => u.alive && Math.hypot(u.pos.x - q.x, u.pos.z - q.z) < 1);
    const rail = [-11.2, -9.8, -6.6, -5.4, -4.2, -3, -1.8, 1.8, 3, 4.2, 9.4, 11.8].map((z) => ({ x: -4, z }))
      .filter((q) => !busy(q) && Math.hypot(q.x - P.pos.x, q.z - P.pos.z) > 6);
    const n = Math.min(4, full - guns.length, rail.length);
    if (n < 2) return;
    F.crewTops = (F.crewTops || 0) + 1; F.crewTopT = rt.t;
    // 崩れた組へは足さない（崩れた組の中で新手が戦い続けて見える）。崩れていれば船倉の鉄砲衆を新しい組にする
    let us;
    if (up(F.teppo)) us = rt.army.spawn(F.teppo, dress([{ type: 'gun', n }], ODA));
    else if (up(F.crewG)) us = rt.army.spawn(F.crewG, dress([{ type: 'gun', n }], ODA));
    else {
      F.crewG = allyGroup(rt, { name: '船倉の鉄砲衆', fixed: true, noAI: true, order: 'hold', fullStrength: true, anchor: { x: -4, z: rail[0].z }, facing: -Math.PI / 2, formation: 'line', ranks: 1, width: n, spacing: 1.1, aggro: 30 },
        dress([{ type: 'gun', n }], ODA));
      F.crewG.ranks = 1; us = F.crewG.units;
    }
    // kaito_play_1211 の15（味方が急に湧く）：船べりの持ち場へじかに立てず、屋形の前（船倉の口）から上がらせ、持ち場まで歩かせる。?k1211k=0 で前
    const hatchFar = Math.hypot(-1 - P.pos.x, 3.6 - P.pos.z) > 5;
    us.forEach((u, i) => { const q = rail[i];
      if (K1211K && hatchFar) { u.pos.set(-2.2 + i * 1.0, DECK.y, 3.6); u.shipPost = { x: q.x, y: DECK.y, z: q.z }; }
      else u.pos.set(q.x, DECK.y, q.z); });
    if (F.crewTops === 1) rt.say('九鬼嘉隆', '船倉の鉄砲衆、手薄な船べりを固めよ！', 3);
  },

  // 11/19 クラウド持ち主（act bot 361〜557秒「九鬼嘉隆の手 n=1」＝旗本が討たれ尽くし、大将が屋形の脇にひとりで立つ）：
  //   九鬼の脇の者が二人を切ったら、船倉の口から槍の者が三人上がって大将の脇を固める（六十秒に一度・戦で三度まで・本人の五歩内には出さない）。
  kukiTop(rt) {
    const F = rt.flags, P = rt.player.u, K = F.kukiU;
    if (!F.kuki || !K?.alive || (F.step || 0) < 3 || F.ending || F.kzYoin || (F.kukiTops || 0) >= (K1226TF ? 8 : 3) || rt.t - (F.kukiTopT ?? -99) < (K1226TF ? 25 : 60)) return;
    const live = F.kuki.units.filter((u) => u !== K && u.alive && !u.fleeing && !u.woundOut && !u.rearWound && !u.gone).length;
    if (live >= (K1226TF ? 5 : 2)) return;
    const spots = [{ x: 0.6, z: 3.6 }, { x: 1.7, z: 3.6 }, { x: 2.8, z: 3.6 }].filter((q) => Math.hypot(q.x - P.pos.x, q.z - P.pos.z) > 5);
    if (spots.length < 2) return;
    F.kukiTops = (F.kukiTops || 0) + 1; F.kukiTopT = rt.t;
    const us = rt.army.spawn(F.kuki, dress([{ type: 'ashigaru', n: spots.length }], ODA));
    us.forEach((u, i) => { const q = deckWay(u, spots[i]); u.pos.set(q.x, DECK.y, q.z); u.shipPost = { x: q.x, y: DECK.y, z: q.z }; });
    if (F.kukiTops === 1) rt.say('九鬼嘉隆', '船倉の者、槍を持ってわしの脇へ！', 3);
  },

  // 11/18 クラウド持ち主（22:58 の残り「大筒衆が尽きても大筒が込められる」）：大筒の脇の込め手が討たれたら、
  //   船倉から水夫が一人ずつ上がって空いた筒の脇に付く（四十秒に一人・戦で六人まで・本人の五歩内には出さない）。
  //   援護の一斉射は込め手の付いた筒から撃つ（込め手の補いが尽きた後だけ、今までどおりどの筒からでも）。
  gunnerTop(rt) {
    const F = rt.flags, P = rt.player.u, G = F.gunners;
    if (!G || (F.step || 0) < 1 || (F.gunTops || 0) >= 6 || rt.t - (F.gunTopT ?? -99) < 40) return;
    // 押し合いで筒の脇から少しずれただけの込め手を討たれたと見ない（三人より多く湧かせない）
    if (G.units.filter((u) => u.alive && !u.fleeing && !u.gone).length >= CANNONS.length) return;
    for (let i = 0; i < CANNONS.length; i++) {
      const q = { x: CANNONS[i].x + 1.0, z: CANNONS[i].z - 0.9 };
      if (gunnerAt(rt, i) || Math.hypot(q.x - P.pos.x, q.z - P.pos.z) < 5) continue;
      if (rt.army.units.some((u) => u.alive && u.team === 1 && Math.abs(u.pos.y - DECK.y) < 0.6 && Math.hypot(u.pos.x - q.x, u.pos.z - q.z) < 4)) continue;
      const us = rt.army.spawn(G, dress([{ type: 'ashigaru', n: 1, o: { hat: 'hachimaki', sode: false, kote: 0 } }], ODA));
      // kaito_play_1211 の15：筒の脇へじかに立てず、船倉の口から上がって筒の脇まで歩く（本人が口の五歩内なら前のまま筒の脇）
      const hatchFar = Math.hypot(-1 - P.pos.x, 3.6 - P.pos.z) > 5;
      for (const u of us) { if (K1211K && hatchFar) u.pos.set(-1, DECK.y, 3.6); else u.pos.set(q.x, DECK.y, q.z); u.shipPost = { x: q.x, y: DECK.y, z: q.z }; }
      F.gunTops = (F.gunTops || 0) + 1; F.gunTopT = rt.t;
      if (F.gunTops === 1) rt.say('九鬼嘉隆', '玉込めの者が討たれた！　水夫、大筒へつけ！', 3);
      return;
    }
  },

  // 史実の決め手。大将の船と思われる一艘を近くへ寄せる。
  decisive(rt) {
    const F = rt.flags;
    F.step = 4; F.stepT = rt.t; F.cannonPost = F.guns[1]; F.flagshipAttended = false; F.pk4s = F.pk || 0;   // K1226KZHO：④の本人の討ちの起点
    // 10/31 大筒へ向かう間、甲板に残る乗り込み勢の刃を浅くする（囲まれて倒れきらない）。
    // 10/31 弓と鉄砲の船も同じ。艫の味方も持ち場から出て、本人の周りの敵へ加勢する。
    for (const g of [F.stern, F.kuki]) if (g && !g.routed) { g.aggro = Math.max(g.aggro || 0, 9); g.seekRange = Math.max(g.seekRange || 0, 10); }
    rt.setPhase('flagship'); rt.objProgress('main', ''); rt.objDone('main'); rt.unmark('guard');
    for (let k = 1; k <= 4; k++) rt.unmark('b' + k);
    if (!this.launchBig(rt)) { this.lose(rt, '敵の大船を見失った。持ち場を立て直せ！'); return; }
    // 大将船の乗員を作った後にそろえ、新しく加わる弓・鉄砲も調整から漏らさない。
    for (const g of rt.army.groups) if (g.team === 1) g.dmgMult = Math.min(g.dmgMult ?? 1, 0.3);
    rt.banner('大将の船', 'あの大船が敵の大将船らしい');
    rt.obj('main', '西の大筒で、大将船の横腹を撃て', 'main');
    rt.say('九鬼嘉隆', 'よく守った！　大船を引き付け、横腹を撃て！', 4);
    // 11/4 p100：印は一つ（AJ・AV15）。大船は頭上の▼（commanderSignTarget）で分かる。大筒の札と赤い札を同時に出さない。
    const c = F.guns[1];
    const post = c.post;
    rt.marker('g1', post, () => cannonLabel(rt, c), { h: 2, guidePriority: 150, guideAlways: true, hideNear: 2.6, hideOnArrival: true,
      routeDistance: () => deckRouteDistance(rt.player.u, post) });
    rt.addInteract('g1', { x: c.x + 1.6, z: c.z }, '大筒を撃つ', () => this.fire(rt, 1), { r: 2.6, hold: KZ_HOLD });
    c.interact = rt.interacts[rt.interacts.length - 1];
  },
  breakFlagship(rt, playerShot) {
    const F = rt.flags;
    if (F.bigSunk || !F.big) return;
    sinkCrew(rt, F.big, kzSwimSpawn);   // 12/26：崩れた大将船の乗り手も敵の数から引く（?try=1 の裏）
    F.bigSunk = true; F.big.damageStage = 1; F.big.hitAt = rt.t; F.big.leak = true; F.big.rudderLost = true; F.big.stopped = true;
    rt.unmark('big'); rt.unmark('g1'); rt.uninteract('g1'); kzMark(rt, 'main', playerShot);   // K1225KZX
    rt.obj('main', '甲板に残る毛利の兵を討て', 'main');
    rt.banner('大鉄砲の轟き', '敵の大船が傾き、周りの小舟が止まる');
    rt.say('九鬼嘉隆', playerShot ? `${nm(rt)}、見事じゃ！　皆の者、続けて撃て！` : '大船が傾いたぞ！　皆の者、甲板を固めよ！', 4);
    // 自船の三門は短い筒煙だけ。大きな白煙を重ねて大将船の崩れを隠さない。
    for (const c of F.guns) rt.army.smoke(c.x - 2, DECK.y + 1.2, c.z, -1, 0, 0.4);
    for (const e of F.escorts) {
      const dx = F.big.x - e.x, dz = F.big.z - e.z, d = Math.hypot(dx, dz) || 1;
      rt.army.smoke(e.x + dx / d * 5, 3, e.z + dz / d * 5, dx / d, dz / d, 2.5);
    }
    rt.army.play('volley', CANNONS[1], 1.6);
    rt.army.smoke(F.big.x, 2, F.big.z, 0, 0, 3);
    // 11/6 fixc0504（critic60）：崩れた大将船は櫓から火を出し、片舷へ傾いて沈みかける（update の bigList）
    F.bigFire = rt.world.addFire(F.big.x, F.big.z, { h: 2.2 - (rt.world.heightAt?.(F.big.x, F.big.z) ?? 0), size: 3 });   // 高さは海底からの差なので、水面の上の櫓へ
    battleEvent(rt, EVENT_VOLLEY, CANNONS[1], F.teppo, 0, true, '大船の大鉄砲が火を吹く');
    battleEvent(rt, EVENT_UNIT_BREAK, F.big, null, 1, true, '敵の大船が崩れ、船団がひるむ');
    // 既存の士気処理へ渡す。討ち取りや作りの一騎打ちにはしない。
    for (const groups of [F.boarders, F.small]) for (const g of groups || []) {
      // 大船に近く、遮られずに崩壊を見た隊から動揺する。甲板の敵を一律に敗走させない。
      const c = g.center(), b = F.big;
      if (Math.hypot(c.x - b.x, c.z - b.z) < 75 && !rt.army.wallBetween(c, -1, b)) { g.flagshipHeard = true; g.morale = Math.max(0, g.morale - 20); }
    }
    F.flagshipHitAt = rt.t;
    if (playerShot) rt.award((t) => t.side.push('引き付けた敵の大船に大鉄砲を当てた'), '敵の大船を打ち崩した');
    for (const b of F.boats) if (b.alive && (!b.supply || !b.passed && !b.damageStage)) {
      // 乗り込みの兵が戻るまでは接舷した舟を動かさない。
      b.remaining = 0;
      if (b.group) b.group.reserveCount = 0;
      b.withdrawing = true;
      b.approach = null;
      // 信長公記の「木津浦へ追上」に合わせる。まず南の沖へ回り、甲板を横切らず川口へ。
      if (b.supply) { b.approach = null; b.landed = false; b.t.x = -45; b.t.z = 180; continue; }
      if (!waitingForBoarders(b)) { b.landed = false; b.t.x = -45; b.t.z = 180; }
    }
  },
  supplyResume(rt) { KZ_HYORO.start(rt, rt.flags.kzCtx || (rt.flags.kzCtx = this.kzCtx(rt))); },   // 続ける時の兵糧船の段の始め（kizugawa/hyorobune.js）
  // 続ける時：兵糧船の段は済んだ事にして（出した荷船は沈め）、続きの二段の始めへ。余韻（8）が目当てなら続きの二段は始めない
  moreResume(rt) {
    const F = rt.flags, S = F.kzHyoro;
    if (S) { S.done = true; for (const b of S.ships) if (b.alive && !b.damageStage && !b.passed) { b.damageStage = 1; b.hitAt = rt.t; b.leak = b.rudderLost = b.stopping = b.smashed = true; } }
    if (rt.resumeCp?.step === 8) return;
    this.win(rt);
  },
  yoinResume(rt) { rt.flags.k652m = 'done'; KZ_YOIN.start(rt, rt.flags.kzCtx || (rt.flags.kzCtx = this.kzCtx(rt))); },
  retreat(rt) {
    const F = rt.flags;
    F.step = 5; F.stepT = rt.t;
    rt.setPhase('withdraw'); rt.objProgress('main', '');
    for (let i = 0; i < 3; i++) { rt.uninteract('g' + i); rt.unmark('g' + i); }
    rt.banner('船団が木津浦へ退く', '大将船を撃たれ、毛利の船が離れていく');
    // 「敵を退けよ」を味方の退却合図に拾わせない。退き太鼓は敵船から。
    rt.obj('main', '甲板を守り、残る敵を押し返せ', 'main');
    rt.army.playFar('sig_nobiki', F.big, 0.9);
    rt.say('九鬼嘉隆', '敵の退き太鼓じゃ！　追わずに甲板を守れ！', 4);
    battleEvent(rt, EVENT_RETREAT, CANNONS[1], null, 1, true, '毛利の船団が木津浦へ離れる');
    rt.world.setTime('day');
    // 11/18 持ち主（act bot「段5で討ち取り0」・目標⑤「甲板の毛利勢を討ち」）：退く船団の殿の小早が一艘、南の乗り口へ最後の斬り込みをかける。
    F.kzRear = null; F.kzRearRetryAt = rt.t;
    // 戦闘中に寄せた荷駄船の動きを引き続き見張る。新しい船を勝手に沈めない。
  },

  // 船団を見送った終幕の後に陸戦用の逆寄せを出すと、兵が海に現れて甲板へ届かない。
  k780NoEndWave(rt, info) { return !!rt.flags.kzYoin?.done && !!info?.scriptedEnd; },
  // 12/28 12:55 UTC クラウド 木津川口の一時間の持ち主（描く act bot --mobile 1237 の 742秒・end ★「自分のすぐそばの敵が6秒以上なにもしない」＝共通の逆寄せの
  //   『取って返す新手』の足軽二人が、締め（新手も崩れた）の後も攻めの号令のまま本人の脇に立ち、勝ちの写真にも▼つきで並んだ）：win が甲板の乗り込み勢へ
  //   する事（noRout を外し士気0）と同じ手を、締めの時に残った新手の組へもする（天王寺の K1224EW と同じ口・数・強さ・締めの刻は同じ）。?k1228kzew=0 で前
  k780Resume(rt) {
    if (/[?&]k1228kzew=0(&|$)/.test(globalThis.location?.search || '')) return false;
    const team = rt.player?.u?.team;
    for (const g of rt.army?.groups || []) if (g && !g.routed && g.name === '取って返す新手' && g.team !== team && g.count > 0) { g.noRout = false; g.morale = 0; g.focus = null; }
    return false;
  },

  win(rt) {
    const F = rt.flags;
    if (F.ending) return;
    if (!F.kzYoin && rt.player.u.alive && kzGyakuHold(rt)) return;   // 12/19 余韻の前の海の逆寄せ（上の kzGyakuHold）
    if (!F.kzYoin && rt.player.u.alive) { KZ_YOIN.start(rt, F.kzCtx || (F.kzCtx = this.kzCtx(rt))); return; }   // 続きの段の後に余韻の三十秒（kizugawa/yoin.js）→ tick で再び win
    // kaito 11/1 の紙：勝ちは「海の補給を断つ」。兵糧船が二艘とも川口の奥へ抜けたら、敵船を退けても負け。
    //   一艘でも抜けたら負けでは厳しすぎた（cloud_ev5 の残り）。一艘を止めれば補給は細り、勝ちとする。
    // 11/6 fixc0504（kaito 十一1・critic60）：兵糧船は目標に無く▼も無い。見えない脇の事で負けにしない（抜けた数は九鬼の声だけ）。
    if (false) {
      rt.missionDangerUntil = 0; if (rt.missionFightAt === undefined || rt.t - rt.missionFightAt < 30) rt.missionFightAt = rt.t - 30;
      rt.say('物見', `兵糧船が${F.supplyPassed}艘、木津の川口へ入った！`, 3);
      this.lose(rt, '兵糧船が本願寺へ抜け、海の補給を断てなかった');
      if (F.ending) return;
    }
    F.ending = true;
    rt.unmark('kuki');
    rt.setPhase('end'); rt.objProgress('main', '');
    for (let i = 1; i <= 4; i++) rt.unmark('b' + i);
    for (const groups of [F.boarders, F.small]) for (const q of groups || []) if (!gone(q)) { q.noRout = false; q.morale = 0; }
    for (let i = 0; i < 3; i++) { rt.uninteract('g' + i); rt.unmark('g' + i); }
    rt.objDone('main');
    if (F.supplyStopped >= 2 && !F.supplyPassed) rt.objDone('supply'); else rt.objFail('supply');
    rt.tracker.main = true;
    const passed = F.supplyPassed || 0;
    rt.award((t) => { t.main = true; t.special = { label: '九鬼の船の持ち場を守り、寄せる敵船を退けた', pts: Math.max(6, 20 - passed * 4) }; }, '任務達成・船の持ち場を守った');
    sfx('horagai', 0.8); rt.after(1, () => sfx('toki', 0.8));
    rt.banner('九鬼の船を守り通した', '毛利の船団は木津浦へ退いた');
    rt.say('九鬼嘉隆', passed === 0 ? `${nm(rt)}、見事じゃ！　川口の守りを続けよ` : `${nm(rt)}、見事じゃ！　物見、抜けた兵糧船を見張れ`, 4);
    // 勝敗確定後は戦の時計が止まるので、余韻の語りは字幕へ直接渡す。
    rt.after(5, () => rt.hud.say('', '石山本願寺との戦いは続く。', 4));
    rt.after(9, () => rt.hud.say('', '秀吉は三木城を囲んでいる。', 3));
    // 海戦はここで閉じる。甲板の外へ歩く共通の追撃では、近い舟の兵を待ち続けてしまう。
    rt.finish({ scriptedEnd: true }, 12);
  },

  update(rt, dt) {
    const F = rt.flags;
    F._kzCrewF = (F._kzCrewF || 0) + 1;
    const motionT = S.reduceMotion ? 0 : rt.t;
    // 大船の上下だけをごく小さく揺らす。歩く床を傾けず、舷と水際に波を見せる。
    const heave = Math.sin(motionT * 0.8) * 0.045;   // 11/6 fixc0504（critic60「甲板が少しも揺れない」）：うねりで船ごとわずかに上下する
    F.deckShip.position.y = heave;
    animateRig(F.deckShip, motionT, !S.reduceMotion);
    for (const c of F.guns) {
      c.m.position.y = DECK.y + 0.72 + heave;
      // 任務が守備・消火へ切り替わったら、近い大筒の操作札も止める。
      if (c.interact) c.interact.r = KZ_ANY && kzBtnOn(F) ? KZ_BTN_R : F.step === 1 || F.step === 4 || kzSupplyGuns(F) ? 2.6 : 0;   // 11/8 kaito「大筒に近づいても何も起きない」：撃つ段は近づけば必ず札を出し、撃てない時は理由を言う
    }
    kzGunButtons(rt, this);
    kzNamedTick(rt);
    seaRemains(rt, dt, motionT);
    F.foeSigns?.tick();
    // 11/6 fixc0823（kaito 九4・九6）：玉込めの間に座らせると、床几の無い甲板で脚が消え、胴だけが板に置かれて見えた。
    //   鉄砲衆は楯板の陰に立ったまま玉を込める。
    for (const u of F.teppo.units) u._crouch = false;
    // 11/6 fixc0823（kaito 一3・critic60「小早の兵が並んで立っているだけ」）：舟の上（perch）の鉄砲と弓は共通の頭で的を選ばない。
    //   寄せた舟から甲板の九鬼勢を一人ずつ狙い、九〜十四秒に一発撃つ（今福の舟と同じ作り）。
    if (F.step >= 1 && !F.ending && !rt.over) for (const b of F.boats) {
      if (!b.alive || b.damageStage || b.withdrawing || !b.group || b.group.routed) continue;
      for (const u of b.group.units) {
        // 退く者や深手で戦列を離れた者は、舟に残っていても射撃へ戻さない。
        if (!u.alive || u.gone || u.dying || u.fleeing || u.woundOut || u.sidearm || u.shipBoat !== b || u.shipTransit?.active || (u.type !== 'gun' && u.type !== 'bow')) continue;
        if ((u.kzShot = (u.kzShot ?? 2 + Math.random() * 8) - dt) > 0) continue;
        u.kzShot = 9 + Math.random() * 5;
        // 屋形の反対側の兵へ撃ち続けず、舷から見通せる相手を選ぶ。
        const okT0 = (o) => !o.isStruct && !o.fleeing && !o.shipBoat && Math.abs(o.pos.y - DECK.y) < 1.5 && !rt.army.wallBetween(u.pos, -1, o.pos);
        // 11/19 クラウド持ち主（act bot：60m 内の敵の鉄砲・弓のうち本人を狙うのは平均0.2人＝甲板に立っても撃たれる怖さが無い）：
        //   舟の射手は指物の目立つ組頭（本人）を五発に一発ほど狙う。見通せて五十五m 内の時だけ。当たりと楯板の陰の傷半分は共通のまま。
        const pu = rt.player?.u;
        // 12/19 05:35 UTC クラウド 木津川口の持ち主（act bot --mobile 0519 の二本：④大将船の段で命三割を切ってから舟の鉄砲に八〜十m で撃たれ倒れた〔鉄砲 179・75〕）：
        //   ③④で本人の命が三割半を切った間は、舟の射手は本人を選ばず甲板の味方を撃つ（撃つ数・強さは同じ・囲みのほどきと同じ一息）。?kz1219mob=0 で前
        // 12/19 14:30 UTC クラウド 木津川口の持ち主（act bot --mobile 1422：⑤兵糧船の段 610〜621秒、舟の鉄砲に十九〜二十六m で三発〔鉄砲 210〕・命71→0）：
        //   同じ一息を⑤より後（兵糧船・続きの段）にも。撃つ数・強さ・味方への狙いは同じ。?kz1219sp5=0 で③④だけ
        // 12/19 16:50 UTC クラウド 木津川口の持ち主（act bot --mobile 1645 の一本：①大筒の段 126〜151秒に舟の鉄砲に二十〜二十八m で四発〔鉄砲 163〕・命110→0 で倒れ〔失〕）：
        //   同じ一息を①②（大筒・火消しの段）にも。撃つ数・強さ・味方への狙いは同じ。?kz1219sp1=0 で③より後だけ
        const spare = KZ1219MOB_ON && (F.step === 3 || F.step === 4 || F.step >= 5 && KZ1219SP5_ON || F.step >= 1 && F.step <= 2 && KZ1219SP1_ON) && pu?.alive && pu.hp < pu.maxHp * 0.35;
        const okT = spare ? (o) => o !== pu && okT0(o) : okT0;
        // 12/20 00:45 UTC クラウド 木津川口の一時間の持ち主（act bot --mobile 描かず 0027・0033 の二本：③ 278〜287秒に舟の鉄砲が三秒で二〜三発本人に当たり命75→35、
        //   ④ 362〜365秒も 78→35＝三割半の一息に入る前の一斉の当たりで倒れた〔鉄砲 175・173〕）：舟の射手が本人を選ぶのは、全部の舟を合わせて四秒に一発まで
        //   （他の射手はその間 甲板の味方を撃つ。撃つ数・強さ・五発に一発の狙いは同じ）。?k1220kzv=0 で前
        const pick = !spare && pu?.alive && Math.random() < 0.2 && Math.hypot(pu.pos.x - u.pos.x, pu.pos.z - u.pos.z) < 55 && okT(pu) &&
          (!K1220KZV || !(rt.t - (F.kzPuShotT ?? -99) < (K1226KZ3G && F.step === 3 && (rt.t - (F.stepT ?? -99) < 25 || K1228KZ3P && pu.hp < pu.maxHp * 0.6) ? 8 : 4)));
        if (pick) F.kzPuShotT = rt.t;
        const t = pick ? pu : rt.army.nearestEnemy(u, 55, spare || !K1220KZV ? okT : (o) => o !== pu && okT0(o));
        if (!t) continue;
        u.heading = Math.atan2(t.pos.x - u.pos.x, t.pos.z - u.pos.z); u.mesh.rotation.y = u.heading;
        if (u.type === 'gun') rt.army.fireGun(u, t); else rt.army.shoot(u, t);
      }
    }
    // 11/19 クラウド持ち主（act bot 511秒★「舷を越えた毛利の鉄砲が本人の二・二m で六秒なにもしない・脇差0」）：
    //   狙いを持つ射手は共通の頭では二歩半でも脇差を抜かない。甲板へ上がった毛利の鉄砲・弓が本人の三歩半内に居たら、脇差を抜いて本人へ掛かる（太田・千石堀と同じ型・一秒に一度）。
    if (F.step >= 1 && !F.ending && !rt.over && !((F.kzSideT = (F.kzSideT || 0) - dt) > 0)) {
      F.kzSideT = 1;
      const me = rt.player.u;
      if (me?.alive) for (const u of rt.army.units) {
        if (!u.alive || u.team !== 1 || u.sidearm || (u.type !== 'gun' && u.type !== 'bow') || u.fleeing || u.woundOut || u.dying || u.perch || u.shipTransit?.active) continue;
        if (Math.abs(u.pos.y - DECK.y) > 0.8 || Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) > 3.5 || rt.army.wallBetween(u.pos, -1, me.pos)) continue;
        try { rt.army.drawSidearm(u); } catch (e) { continue; }
        u.target = me; u.atk = null; u.watch = null; u.aiT = Math.min(u.aiT || 0, 0.3);
      }
    }
    // 11/6 fixc0823（critic60「水桶を持つ姿が無い」）：水桶を取ったら、火へ掛けるまで右手の脇に提げて歩く。
    {
      const R = rigParts(), p = rt.player.u;
      if (!F.carryBucket && R.bucket) {
        const g = new THREE.Group(), M = shipMats();
        g.add(new THREE.Mesh(R.bucket, M.board));
        for (let j = 0; j < 2; j++) { const band = new THREE.Mesh(R.bucketBand, M.rope); band.position.y = -.15 + j * .4; band.scale.setScalar(.31 + j * .023); g.add(band); }
        const w = new THREE.Mesh(R.bucketWater, R.bucketWaterMat); w.position.y = .2; g.add(w);
        g.scale.setScalar(0.55); g.visible = false; rt.scene.add(g); F.carryBucket = g;
        // 水柱も一つを使い回す。最後の火を消して段が替わる時も、掛け終わるまで残す。
        F.carryWater = new THREE.Mesh(new THREE.CylinderGeometry(.055, .13, 1, 6), R.bucketWaterMat);
        F.carryWater.visible = false; rt.scene.add(F.carryWater);
        F.carryWaterDir = new THREE.Vector3(); F.carryWaterUp = new THREE.Vector3(0, 1, 0);
      }
      const g = F.carryBucket;
      if (g) {
        const age = rt.t - (F.bucketPourAt ?? -Infinity);
        const pouring = age >= 0 && age < .7 && !!F.bucketPourTarget;
        g.visible = (!!F.water && F.step === 2 || pouring) && p.alive && !F.ending && !rt.over;
        F.carryWater.visible = g.visible && pouring;
        if (g.visible) {
          // 視点だけを回しても桶が体の周りを回らないよう、持ち手の体の向きに合わせる。
          const h = p.heading ?? rt.player.yaw ?? 0, sn = Math.sin(h), cs = Math.cos(h);
          const swing = S.reduceMotion ? 0 : Math.sin(rt.t * 7) * 0.04 * Math.min(1, p.moving || 0);
          g.position.set(p.pos.x + sn * 0.25 - cs * 0.38, p.pos.y + 0.5 + swing, p.pos.z + cs * 0.25 + sn * 0.38);
          g.rotation.set(0, h, pouring ? (S.reduceMotion ? -.9 : -Math.sin(age / .7 * Math.PI) * 1.2) : swing * 2);
          if (pouring) {
            const q = F.bucketPourTarget, w = F.carryWater, d = F.carryWaterDir;
            d.set(q.x - g.position.x, DECK.y + .08 - g.position.y, q.z - g.position.z);
            const length = d.length();
            w.position.copy(g.position).addScaledVector(d, .5);
            w.scale.set(1, length, 1);
            if (length > .001) w.quaternion.setFromUnitVectors(F.carryWaterUp, d.multiplyScalar(1 / length));
          }
        }
      }
    }
    updateHouroku(rt, motionT);
    seaAmbient(rt, dt);
    shipSail(rt, dt);
    // 波の頂点と法線は毎秒十回だけ。自船の床は固定したまま。
    if (rt.t >= F.waveAt) {
      F.waveAt = rt.t + 0.1;
      for (const m of rt.world.mountains.children) m.material.uniforms.vis.value = rt.world.mountU.vis.value * (1.45 - m.material.uniforms.layer.value * 0.15);
      // K738 12/01：波の頂点の輪は update の外の小さい関数で回す（update は大きすぎて畳まれず、頂点ごとの小数が毎回箱になり一コマ約1MBを取っていた・同じ式・同じ答え）
      const p = F.sea.geometry.attributes.position, n = F.sea.geometry.attributes.normal;
      seaWaveTick(F, p.array, n.array, p.count, motionT);
      p.needsUpdate = n.needsUpdate = true;
      F.waterU.waterTime.value = motionT;
      F.waterU.shipFlow.value = S.reduceMotion ? 0 : motionT * 0.6;   // 潮の流れ（自船の進みは shipPos で別に足す）
      F.waterU.waterWind.value.set(WIND_STATE.dirX, WIND_STATE.dirZ);
      updateSeaFoam(rt, motionT);
    }
    // 崩れた隊の印は消す
    for (let i = rt.markers.length - 1; i >= 0; i--) { const m = rt.markers[i]; if (m.group && gone(m.group)) rt.unmark(m.id); }
    // 舷の守りで両軍を船内に留める。敗走兵は接舷口で小舟へ戻る。
    for (const mouth of F.shipMouths) if (!mouth.solid.struct.opened) {
      for (const b of F.boats) if (b.exit && b.landed && b.damageStage && b.from === mouth.from && (b.from === 's' || Math.abs(b.exit.z - mouth.z) < 1)) { mouth.solid.struct.opened = true; break; }
    }
    // 11/18 クラウド持ち主（描かずの通し 244〜294秒：甲板の敵12・本人の八歩内0＝乗り口の印に本人ひとり）：
    //   ③で本人の八歩内に甲板の敵が二人より少ない間、艫の先手（舷を越えた毛利勢）から一番近い一人の持ち場を乗り口の印の脇へ移す。
    //   向けるのは同時に二人まで・四秒に一人・本人の命が六割半以上の時だけ（新手の乗り込みは前のまま絞る。前の直し 33eedd62 は新手を三人足して倒れが増えた）。
    //   ⑤（退き太鼓の後の「残る敵を押し返せ」・約三分）も同じ。印が無いので、向ける先は本人の今いる所の脇（甲板の内）。
    // 11/18 夜50-31（描かずの通し 236〜388秒：艫の先手の持ち場 (-2.3〜-4.5, 4〜6.6) が九鬼 (1,4) の六歩内で、九鬼の危機が段の間ずっと続き、
    //   ここが止まって本人は北の乗り口 (-4,-11) で百秒余り敵0のままだった）：九鬼の危機の間も、本人が九鬼から九歩より遠ければ向ける。
    //   その時は九鬼に一番近い一人を本人の所へ向ける（九鬼の周りが薄くなり、本人には相手が来る）。
    const kp = F.kukiU?.pos;
    const farKuki = (q) => !kp || Math.hypot(q.x - kp.x, q.z - kp.z) >= 7;
    if ((F.step === 3 || F.step === 5 && !F.ending) && F.openingBoard && (!F.kukiDanger || !F.roofDanger && kp && Math.hypot(rt.player.u.pos.x - kp.x, rt.player.u.pos.z - kp.z) >= 9) && rt.t >= (F.pullGuardAt || 0)) {
      F.pullGuardAt = rt.t + 4;
      const P = rt.player.u;
      if (P.alive && P.hp >= P.maxHp * 0.65 && Math.abs(P.pos.y - DECK.y) < 0.5) {
        let near = 0, pulled = 0, best = null, bd = 1e9;
        for (const u of deckFoes(rt)) if (deckEnemy(u) && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 8) near++;
        const from = F.kukiDanger && kp ? kp : P.pos;
        for (const u of F.openingBoard.units) {
          if (!u.alive || u.fleeing || u.woundOut || u.dying || !u.shipPost) continue;
          // 向けた先へ着いても本人が六歩より遠く、相手もいない者は、向け直しの数に戻す（描かずの通しで一人が (-4,-3) に六十秒立った）。
          if (u.kzPulled && !u.target && Math.hypot(u.pos.x - u.shipPost.x, u.pos.z - u.shipPost.z) < 1.6 && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 6) u.kzPulled = false;
          if (u.kzPulled) { pulled++; continue; }
          const d = Math.hypot(u.pos.x - from.x, u.pos.z - from.z);
          if (d < bd) { bd = d; best = u; }
        }
        // 向ける先が九鬼の七歩内なら向けない（11/18 描かずの通し：乗り口の印 (-3,0) が九鬼 (1,4) の脇で、向けた一人が九鬼の危機を起こした）。
        const at = F.step === 3 && farKuki(F.guardPost) ? F.guardPost : farKuki(P.pos) ? P.pos : null;
        if (near < 2 && pulled < 2 && best && at) {
          best.kzPulled = true;
          best.shipPost = { x: Math.min(DECK.x1 - 0.6, Math.max(DECK.x0 + 0.6, at.x)), y: DECK.y,
            z: Math.min(DECK.z1 - 0.6, Math.max(DECK.z0 + 0.6, at.z + (pulled ? -1.4 : 1.4))) };
          best.target = null; best.watch = null;
          best.moveTo = deckWay(best, best.shipPost); best.aiT = 0;
        }
      }
    }
    F.deckAttackers = 0;
    let alive = 0;
    for (const u of rt.army.units) {
      if (u.alive) alive++;
      if (!u.alive) continue;
      // 11/21 クラウド持ち主（K564 重さ）：舟に乗ったままの千七百余りは、甲板の数えに入らないので先に溺れの見張りだけして次へ（前と同じ結果）
      if (u.shipBoat && !u.shipTransit?.active) { if (u.pos.y <= 0) rt.army.damage(u, u.maxHp * dt / 5, null); continue; }
      // 11/18 夜50-31（描かずの通し 287〜357秒：艫に控える先手12〜14人が上限六を埋め、乗り口に着いた小早四艘（各十人）が一人も上がらず
      //   舟の上で棒立ち＝歴史好き bot「舟の毛利勢17人が止まったまま」・せっかち bot「60秒敵がいない」）：乗り口の段は、艫に控えたままの
      //   先手（向けられていない者）を乗り込みの数に入れない。上がるのは舟から来る新手の六人まで（前と同じ）。
      if ((deckEnemy(u) || u.team === 1 && !u.fleeing && !u.woundOut && u.shipTransit?.active) && !(F.step === 3 && u.group === F.openingBoard && !u.kzPulled)) F.deckAttackers++;
      if (u.shipBoat || u.shipTransit?.active) {
        if (u.pos.y <= 0 && !u.shipTransit?.active) rt.army.damage(u, u.maxHp * dt / 5, null);
        continue;
      }
      const boat = u.group?.boat;
      // 倒れた兵を帰船の歩みに戻さず、甲板に倒れたままにする。
      if (u.team === 1 && !u.gone && !u.dying && !u.woundOut && (u.fleeing || boat?.withdrawing) && boat?.exit && boat.alive && !boat.damageStage && Math.hypot(u.pos.x - boat.landing.x, u.pos.z - boat.landing.z) < 1 &&
        // 12/27 01:45 UTC クラウド 木津川口の一時間の持ち主（17663 の★「兵が一息で飛んだ」：退く毛利勢が甲板 (-6,1) から沖の舟 (-23,1) へ一秒で移った）：
        //   帰船の歩み（板を一・八秒で渡る）は舟が乗り口に着いている時だけ。深手の間に舟が離れた後で起き上がり退いて来た者が、離れて行く舟の板の口まで
        //   十〜二十m を一・八秒で海の上を滑っていた。舟が着いていない（板の口が乗り口から十二m より遠い）時は帰船を始めず、甲板の縁で退く者のまま（数・出し入れは触らない）。?k1227kzrt=0 で前
        (!K1227KZRT || boat.landed && Math.hypot(boat.boardPoint.x - boat.landing.x, boat.boardPoint.z - boat.landing.z) < 12) &&
        // 12/27 12:55 UTC 同じ持ち主（act bot 1245 の写し：帰船の歩みを始めた者が八秒より後に初めて置き直され、歩みが尽きた扱いで乗り口 (3,12) から舟の床へ一コマで移った。
        //   舟は着いて板も渡っていた＝その者が舟の組の並び（boat.group.units）から外れていて、舟の置き直しが数えなかった）：舟の組の並びに居る者だけ帰船の歩みを始める。K1227KZRB
        //   → 12/27 13:05 取り下げ：合わせた main の act bot 1256 で飛び（220秒・2回）と帰船の止まり（539秒）が残り、一本は 717秒「屋形を敵に奪われた」で負けた（甲板に残す者が屋形の数えに入る見立て）。入れない
        true) {
        const tr = u.shipTransit;
        if (tr) {
          tr.active = true; tr.returning = true; tr.start = rt.t; tr.seenT = rt.t; tr.dur = 0; tr.x = u.pos.x; tr.y = u.pos.y; tr.z = u.pos.z;
          tr.heading = u.heading; tr.stepped = false;
          u.shipPost = u.perch = u.shipHold;
          u.shipPost.x = u.pos.x; u.shipPost.y = u.pos.y; u.shipPost.z = u.pos.z;
        }
        continue;
      }
      // 11/18 夜50-31（中学生 bot 744〜759秒：小早の離れた艫の乗り口 (3,13) から本人が海へ歩き出て、十五秒で溺れて倒れた）：
      //   本人は舷の上（甲板の高さ）で外へ出たら、甲板の縁の内へ戻す。兵が舷から落ちる姿と傷はそのまま。
      if (u === rt.player.u && u.pos.y > DECK.y - 0.6 && (u.pos.x < DECK.x0 || u.pos.x > DECK.x1 || u.pos.z < DECK.z0 || u.pos.z > DECK.z1)) {
        u.pos.x = Math.min(DECK.x1 - 0.3, Math.max(DECK.x0 + 0.3, u.pos.x)); u.pos.z = Math.min(DECK.z1 - 0.3, Math.max(DECK.z0 + 0.3, u.pos.z));
        continue;
      }
      if (u.pos.x < DECK.x0 || u.pos.x > DECK.x1 || u.pos.z < DECK.z0 || u.pos.z > DECK.z1) {
        // 足を水面に置くと海の上を歩いて見える。肩まで沈め、傷と退場は元のまま。
        u.pos.y = -1.1; u.mesh.position.y = u.pos.y;
        rt.army.damage(u, u.maxHp * dt / 5, null);
      }
    }
    // 矢や落水で直接倒れた時も、共通の重傷・やり直し・結果へ渡す。
    // 札の待ち時間は共通側が進める。倒れたまま任務だけ残る時間を作らない。
    if (!rt.player.u.alive && !rt.over && !rt.retryOpen) rt.playerDown();
    if (F.ending || rt.over || !rt.player.u.alive) return;
    // 大筒だけを案内したまま、見えない屋形の大将が深手になるのを防ぐ。
    if (rt.t >= (F.kukiCheckAt || 0)) {
      F.kukiCheckAt = rt.t + 0.5;
      // 大将船を撃つ段では、離れた敵は護衛へ任せる。屋形への圧力と深手は別に監視する。
      const kukiThreat = F.step !== 2 && nearestDeckThreat(rt, F.kukiU, kukiThreatRadius(F));
      const wasRoofDanger = !!F.roofDanger;
      F.roofDanger = F.step !== 2 && F.deckLost > 2;
      // 艫の水夫は元の持ち場から六歩しか追えず、屋形が押されても東脇で待ち続けていた。
      // 危機の時は既存の四人を前の守りへ回す。位置は変えず、屋形を回る道を歩かせる。
      if (F.roofDanger && !F.sternRelief && !F.stern.routed) {
        F.sternRelief = true;
        let file = 0;
        for (const u of F.stern.units) if (u.type === 'ashigaru') {
          const x = -1.8 + file++ * 1.2;
          if (!u.alive || u.fleeing || u.woundOut || u.rearWound || u.downed) continue;
          u.shipPost.x = x; u.shipPost.z = 3.4;
          u.target = null; u.watch = null;
          u.moveTo = deckWay(u, u.shipPost); u.aiT = 0;
        }
      }
      // 10/30：乗り口を守る段で屋形の前が押されたら、屋形の中に控えた水夫と槍の者が一度だけ戸口から出て大将を囲む。
      //   開戦から艫で斬り合った鉄砲衆・水夫が減っても、南の乗り口を守る遊び手が屋形を奪われきらないようにする。人数は推定。
      if (F.roofDanger && F.step >= 3 && !F.cabinSally) {
        F.cabinSally = allyGroup(rt, { name: '屋形の水夫', fixed: true, fullStrength: true, noAI: true, order: 'hold', seekRange: 6, anchor: { x: F.roofPost.x, z: F.roofPost.z }, facing: Math.PI, formation: 'ring', spacing: 1, aggro: 5 },
          dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 5 }], ODA));
        F.cabinSally.kzCabinGuard = true;
        // 六人を一点へ集めず、屋形の前に二列の持ち場を割り当てる。
        for (const u of F.cabinSally.units) {
          const x = -1.6 + (u.slot % 3) * 1.2, z = 4.8 - Math.floor(u.slot / 3) * 1.4;
          u.pos.set(x, DECK.y, z); u.shipPost = { x, y: DECK.y, z };
        }
    rt.say('九鬼嘉隆', '屋形の者ども、前へ出て敵を防げ！', 3);
      }
      // 九鬼の印に着いて何も起きない間は、九鬼が声をかける（K175：着いたら必ず一つ起こす）。三十秒に一度まで。
      // 11/18 クラウド：act bot が九鬼の名の印の9m内へ寄って6秒何も起きなかった（427秒・board）。声の輪を9mへ広げ、
      //   甲板に敵がいない間なら、言葉どおり沖の小早を乗り口へ寄せる（新手が本当に来る）。
      if (F.step === 3 && F.kukiU?.alive && rt.player.u.alive && Math.hypot(rt.player.u.pos.x - F.kukiU.pos.x, rt.player.u.pos.z - F.kukiU.pos.z) < 9 && rt.t - (F.kukiGreetT ?? -99) > 30) {
        F.kukiGreetT = rt.t;
        rt.say('九鬼嘉隆', '新手が来るぞ。乗り口を固めよ', 3);
        if (!rt.army.nearestEnemy(rt.player.u, 20)) this.surge(rt);
      }
      // 乗り口の段で本人の二十歩内に敵がいない時が五秒続いたら、物見が沖の新手を告げ、小早を乗り口へ寄せる（act bot：434秒に敵も声も無い間）
      if ((F.step === 3 || F.step === 4 && !F.bigSunk) && rt.player.u.alive && !rt.army.nearestEnemy(rt.player.u, 20)) {   // 段4も大船が崩れるまでは小早が寄せ続ける
        F.boardLull ||= rt.t;   // この判定は半秒ごと。敵がいなくなった時刻から数える
        // 11/18 クラウド持ち主（act bot 討ち取り4〜7「斬り合う相手が少なくて退屈」）：敵のいない間を五秒→三秒・寄せの間を二十秒→十二秒へ（数・強さは同じ・寄せる舟は空いた乗り口だけ）
        if (rt.t - F.boardLull > 3 && rt.t - (F.boardLullT ?? -99) > 12) {
          F.boardLull = rt.t; F.boardLullT = rt.t;
          const sN = this.surge(rt), lateW = () => this.launch(rt, 'w', F.step === 4 ? 0 : null);
          // 12/12 17:55：surge が今一艘出したら、一艘多くの分は〇・二秒ずらす（一コマに二艘作らない・?k1212kzv=0 で前）
          const sent = sN + (K1212KZV && sN ? (rt.after(0.2, () => { if (rt.flags === F && !F.ending && !rt.over) lateW(); }), 0) : lateW() ? 1 : 0);   // 11/18 ギ三：敵のいない間は寄せを一艘多く（討ち取り6の薄さ）
          // 11/18 夜50-31（せっかち bot 351〜411秒：三十歩内に敵なし）：乗り口が寄せる途中の小早で塞がっていて新手を出せない間は、
          //   寄せる途中の小早の櫓を速める（数・強さは同じ）。
          if (!sent) for (const q of F.boats) if (q.alive && !q.landed && !q.hold && !q.damageStage && !q.withdrawing && !q.big && !q.supply && !q.ranged) q.sp = Math.max(q.sp || 0, 7);
          if ((sent || F.boats.some((b) => b.alive && !b.withdrawing && !b.damageStage)) && noticeReady(rt, 'board-lull', 20)) rt.say('物見', rt.t % 2 < 1 ? '沖から小早が寄せる！　乗り口へ！' : '新手の小早じゃ！　鉤縄が来るぞ！', 3);
        }
      } else F.boardLull = 0;
      if (F.step === 3 || F.step === 4 && !F.bigSunk) this.topSquad(rt);
      this.crewTop(rt);
      this.gunnerTop(rt);
      this.kukiTop(rt);
      const kukiDanger = F.roofDanger || !!kukiThreat;
      if (kukiDanger !== !!F.kukiDanger || F.roofDanger !== wasRoofDanger) {
        F.kukiDanger = kukiDanger;
        if (kukiDanger) F.kukiDangerT = rt.t; else F.kukiOffT = rt.t;
        // 救援の印を出すかは、下の目の前の敵と合わせた判定へ任せる。
        if (!kukiDanger) for (const m of rt.markers) if (m.id === 'kuki') m.noGuide = true;
        // 12/05 クラウド 木津川口の持ち主（act bot 89〜91秒：「目の前の敵へ」「九鬼嘉隆を守れ」「目の前の敵へ」が一秒ごとに替わった）：
        //   札をすぐ出し直すのは九鬼の危急の始まりだけ。終わりは下の保ち（三秒）に任せる
        if (kukiDanger) F.cannonGuardStep = -1;
        if (rt.missionGuide) rt.missionGuide.scan = 0;
        const word = F.roofDanger ? '屋形の前へ戻れ！　槍で押し返せ！' : F.kukiRetired ? '屋形の脇へ回れ！　槍で殿を守れ！' : '屋形の前へ戻れ！　槍で殿を守れ！';
        // 同じ呼び声を十秒ごとに繰り返さない。船頭の叫びは四十秒あける（11/6 fix4）。
        // 11/6 fixc0504（critic60：44〜175秒に七回）：同じ文は九十秒、船頭の叫びは六十秒あける。
        if (kukiDanger && noticeReady(rt, word, 90) && noticeReady(rt, 'sendou-danger', 60)) rt.say('船頭', word, 4);
      }
    }
    if (F.kukiU.alive && F.kukiU.hp <= F.kukiU.maxHp * 0.75 && !F.kukiWarn) {
      F.kukiWarn = true; rt.say('船頭', '殿が傷を負った！　屋形で敵を食い止めよ！', 5);
    }
    // 消火の段の勝敗は下の火の判定に任せる。ほかの失敗条件で水運びを打ち切らない。
    const fireProtected = F.step === 2 || !!F.kzYoin;
    // 九鬼は四割より下へは削らせない（周りの旗本が庇う）。乗り口で戦い続けた者を、大将の傷だけで負けにしない（bot 10/26）。
    if (F.kukiU.alive && !F.kukiU.woundOut && F.kukiU.hp < F.kukiU.maxHp * 0.6) { F.kukiU.hp = Math.max(F.kukiU.hp, F.kukiU.maxHp * 0.4); F.kukiU.invuln = true; }
    if (!fireProtected && !F.kukiU.alive) { this.lose(rt, '九鬼嘉隆が深手を負った。持ち場を退け！'); return; }
    let guards = 0;
    for (const u of F.kuki.units) if (u !== F.kukiU && u.alive && !u.fleeing && !u.woundOut) guards++;
    if (!F.kukiRetired && (F.kukiWarn || guards < Math.max(3, (F.kuki.initial - 1) / 2) || F.deckLost > 3)) {
      // 南の乗り口は (3.8, 10)。傷ついた大将をその一歩前へ退かせない。
      // 屋形の東脇でも前の護衛に近い所へ下げ、戻る通路を残す。
      F.kukiRetired = true; F.kukiU.shipPost.x = 3.8; F.kukiU.shipPost.z = 6;
      if (!/[?&]k1219kzk=0(&|$)/.test(globalThis.location?.search || '')) F.kukiU.kzLeash = 2.5;
      F.kukiU.target = null; F.kukiU.watch = null;
      F.kukiU.moveTo = deckWay(F.kukiU, F.kukiU.shipPost); F.kukiU.aiT = 0;
      rt.say('船頭', '殿を屋形の奥へ！　乗り口の敵を押し返せ！', 4);
    }
    // 全軍の走査は五分の一秒ごとに行い、押されている時間は毎コマ数える。
    if (!F.kzYoin && rt.t >= (F.roofPressureAt || 0)) {
      F.roofPressureAt = rt.t + 0.2;
      F.roofPressure = 0; F.roofEnemy = null;
      // 倒れかけた兵や退場した兵も、入口を押す人数に数えない。
      // 上甲板や屋形の壁の向こうにいる兵は、入口の取り合いに数えない。
      for (const u of rt.army.units) if (u.alive && !u.gone && !u.dying && !u.downed && !u.noTarget && !u.fleeing && !u.woundOut && deckMeleeThreat(u) &&
          Math.hypot(u.pos.x - F.roofPost.x, u.pos.z - F.roofPost.z) < 4 &&
          !rt.army.wallBetween(F.roofPost, -1, u.pos)) {
        F.roofPressure += u.team === 1 ? 1 : -1;
        if (u.team === 1 && !F.roofEnemy) F.roofEnemy = u;
      }
    }
    // 12/19 13:50 UTC クラウド 木津川口の持ち主（物差し⑤・act bot 1214・1333）：兵糧船の段（6）で、本人が任務どおり西の大筒に付く間や、
    //   取って返す村上の小早と艫で斬り合う間に、屋形の前を三十二秒押されて負けた（一人で二か所は守れない）。
    //   この段で本人が大筒に付く／四m 内の敵と斬り合う間は、奪われの刻を止める（0 には戻さない・離れたら続きから数える。?k1219kzh=0 で前）
    const pP = rt.player?.u?.pos;
    // 12/19 21:45 UTC 同じ持ち主（act bot 2138・④大将船の段 366秒）：大将船を撃つ段（4）でも、本人が艫で四m 内の敵と斬り合う間に
    //   屋形の前を三十二秒押されて負けた。④も同じく、大筒に付く／斬り合う間は奪われの刻を止める（?k1219kzh4=0 で前）
    const busyDuty = KZ1219HOLD && (F.step === 6 || F.step === 4 && KZ1219HOLD4) && F.k652m !== 'on' && pP && rt.player.u.alive &&
      (CANNONS.some((c) => Math.hypot(pP.x - (c.x + 1.6), pP.z - c.z) < 3.5) || !!rt.army.nearestEnemy(rt.player.u, 4));
    F.deckLost = !F.kzYoin && F.roofPressure > 0 ? F.deckLost + (busyDuty ? 0 : dt) : 0;
    // 兵糧船の取り逃しは脇の手柄だけ。大将船を崩す本筋を打ち切らない。
    if (F.deckLost > 0 && rt.t >= (F.deckWarnAt || 0)) {
      F.deckWarnAt = rt.t + 8;
      if (noticeReady(rt, '屋形に敵が入った！　押し返せ')) rt.bark('屋形に敵が入った！　押し返せ', true);
    }
    // 西の大筒から屋形の角を回って戻り、構えて押し返す時間を残す。
    if (!fireProtected && F.deckLost >= (F.step >= 3 ? 32 : 20)) { this.lose(rt, '屋形を敵に奪われた。船を離せ！'); return; }   // 10/30 乗り口を守る段も、南の乗り口から屋形の前へ戻る間を残す（bot が二度、南で戦う間に奪われた）
    // 供船の大筒が十四秒ごとに沖を撃つ。自分の砲撃の手柄や命中判定には加えない。
    const salvo = F.salvo;
    if (F.step >= 1 && F.step <= 4 && !F.bigSunk && rt.t >= salvo.next) {
      salvo.next = rt.t + 14;
      const e = F.escorts[2], target = F.boats.find(b => b.alive && !b.damageStage && !b.withdrawing);
      if (!e.group.routed && target) {
        const z = (salvo.shot++ % 3 - 1) * 8, sn = Math.sin(e.m.rotation.y), cs = Math.cos(e.m.rotation.y);
        salvo.muzzle.x = e.x - 5.4 * cs + z * sn; salvo.muzzle.y = 3.4; salvo.muzzle.z = e.z + 5.4 * sn + z * cs;
        salvo.hit.x = target.x + 4; salvo.hit.y = 0.5; salvo.hit.z = target.z + 3; salvo.at = rt.t;
        rt.army.play('volley', salvo.muzzle, 1.2);
        rt.army.smoke(salvo.muzzle.x, salvo.muzzle.y, salvo.muzzle.z, -cs, sn, 2);
      }
    }
    const shotAge = rt.t - salvo.at;
    salvo.flash.visible = !S.reduceMotion && shotAge >= 0 && shotAge < 0.16;
    salvo.flash.position.set(salvo.muzzle.x, salvo.muzzle.y, salvo.muzzle.z); salvo.flash.scale.setScalar(0.7);
    salvo.splash.visible = shotAge >= 0.5 && shotAge < 1.5;
    salvo.splash.position.set(salvo.hit.x, salvo.hit.y, salvo.hit.z);
    salvo.splash.scale.set(2, S.reduceMotion ? 2.4 : Math.max(0.1, 3.4 * Math.sin((shotAge - 0.5) * Math.PI)), 2);
    salvo.splash.position.y = salvo.hit.y + salvo.splash.scale.y * 0.5 - 0.15;   // 根元を水面に置く（形は中心が原点）
    const cannonSplash = F.cannonSplash, splashAge = rt.t - cannonSplash.at;
    cannonSplash.mesh.visible = splashAge >= 0.5 && splashAge < 1.5 && !rt.army?.k89on;   // K1889：寄せて見せる間は水しぶきの粒で上げる（k1889_utta.js）
    cannonSplash.mesh.scale.set(2, S.reduceMotion ? 2.4 : Math.max(0.1, 3.4 * Math.sin((splashAge - 0.5) * Math.PI)), 2);
    cannonSplash.mesh.position.y = cannonSplash.mesh.scale.y * 0.5 - 0.15;
    cannonFx(rt, dt);
    if (KZ_AIM) {
      aimTick(rt, dt, kzBtnOn(F) && !rt.over && !!rt.player?.u?.alive, DECK.y + heave);
      swimTick(rt);
      // 撃った筒は一瞬後ろへ跳ねて戻る
      for (const c of F.guns) { const k = rt.t - (c.kick ?? -9); c.m.position.x = c.x - 0.8 + (k >= 0 && k < 0.5 ? 0.45 * Math.sin(Math.min(1, k / 0.5) * Math.PI) : 0); }
      // 燃える小早の火は船と一緒に傾き沈み、船が消えたら消す
      for (const b of F.boats) if (b.kzFire) {
        const f = b.kzFire;
        const sunk = Math.min(4.2, (rt.t - (b.hitAt ?? rt.t)) * 0.22);   // 割れた小早の沈み（上の沈没と同じ速さ）
        if (!b.alive || sunk > 1.4) { rt.world.removeFire(f); b.kzFire = null; F.kzBurning = Math.max(0, (F.kzBurning || 1) - 1); continue; }
        f.x = b.m.position.x; f.z = b.m.position.z; f.base = 1.3 - sunk + f.size * 0.35;
        if (f.flame) f.flame.position.set(f.x, f.base, f.z);
        if (f.inner) f.inner.position.set(f.x, f.base - f.size * 0.08, f.z);
        if (f.glow) { f.glow.position.x = f.x; f.glow.position.z = f.z; }
        rt.world.moveSmokeColumn?.(f.smoke, f.x, f.base + f.size * 0.5, f.z);
      }
    }
    // 小早を動かす・沈める
    for (const b of F.boats) {
      if (!b.alive) {
        if (b.sinkT !== undefined) {
          b.sinkT += dt;
          const small = !b.big && !b.supply;
          b.m.position.y = -Math.min(small ? 4.2 : 0.65, b.sinkT * (b.smashed ? 0.22 : small ? 0.08 : 0.03));
          b.m.rotation.z = Math.min(small ? (b.smashed ? 0.45 : 0.28) : 0.18, b.sinkT * (b.smashed ? 0.05 : 0.008));
        }
        continue;
      }
      if (b.damageStage) {
        const age = rt.t - b.hitAt;
        b.damageStage = age < 8 ? 1 : 2;
        if (b.supply && age >= 8 && !b.stopped) {
          b.stopped = true; F.supplyStopped++;
          rt.objProgress('supply', `止まった兵糧船：${F.supplyStopped}艘。抜けた船：${F.supplyPassed}艘`);
          if (F.supplyStopped >= 2 && !F.supplyPassed) rt.objDone('supply');
          if (b.hitByPlayer) rt.award((t) => { if (!t.side.includes('毛利の荷駄船を打ち止めた')) t.side.push('毛利の荷駄船を打ち止めた'); }, `兵糧船一艘を止めた。合計${F.supplyStopped}艘`);
        }
        // 小早は旗竿の先まで沈める。船体が沈んだ後に旗だけ海上へ残さない。
        // 退場後も同じ速さ・深さへつなぎ、途中で船体が浮き上がらないようにする。
        const small = !b.big && !b.supply;
        // 大筒で割れた小早は早く傾いて沈む（十数秒で舷まで）。見せかけでなく当たった船が沈むと分かるように
        const sink = b.smashed ? 0.22 : small ? 0.08 : 0.03;
        b.m.position.y = -Math.min(small ? 4.2 : 0.65, age * sink);
        b.m.rotation.z = Math.min(small ? (b.smashed ? 0.45 : 0.28) : 0.18, age * (b.smashed ? 0.05 : 0.008));
        if (b.m.userData.crew) b.m.userData.crew.position.z = -Math.min(2.5, Math.max(0, age - 4) * 0.2);
        if (age >= (b.big || b.supply ? 90 : 45)) { b.alive = false; b.sinkT = age; continue; }
      } else floatShip(b.m, motionT, !b.landed && !S.reduceMotion, !!b.big);
      stopShipOverlap(rt, b);
      if (b.landed) {
        // 寄せた大将船は横腹を向ける。狭い船首を狙って撃ち続ける待ち合いにしない。
        if (b.big && !b.damageStage) {
          const turn = Math.atan2(Math.sin(-b.m.rotation.y), Math.cos(-b.m.rotation.y));
          b.m.rotation.y += Math.max(-dt * 0.35, Math.min(dt * 0.35, turn));
          stopShipOverlap(rt, b);
          continue;
        }
        if (b.supply) continue;
        if (b.ranged) { if (!b.withdrawing) continue; b.landed = false; }
        if (b.group?.routed) { b.remaining = 0; b.group.reserveCount = 0; b.withdrawing = true; }
        const waiting = waitingForBoarders(b);
        if (!b.remaining && b.group && !waiting) b.withdrawing = true;
        if (b.withdrawing && !waiting) { b.landed = false; b.t.x = F.bigSunk ? -45 : -350; b.t.z = F.bigSunk ? 180 : 220; }
        else { alive += this.boardFromBoat(rt, b, alive); continue; }
      }
      const dx = b.t.x - b.x, dz = b.t.z - b.z, d = Math.hypot(dx, dz);
      // 風と潮：追い風・満ち潮で速く、向かい風・引き潮で遅い（ゆっくり変わる）。浸水した船は遅く、舵の壊れた船は流される
      const wt = 1; // 短い戦闘中に潮を何度も満ち引きさせない。風向・潮位の史料は未確定。
      const sp = (b.sp || 2.5) * wt * (b.damageStage ? Math.max(0, 1 - (rt.t - b.hitAt) / 8) : b.leak ? 0.72 : 1);
      if (b.rudderLost) b.z += Math.sin(rt.t * 0.7 + b.x) * 2.2 * dt;
      // 乗り口へ着く前に舳先をそろえる。位置だけで接舷を終えると、
      // 横を向いた舟から長い板が海を斜めに渡り、兵が宙を歩いて見える。
      const mooring = b.exit && !b.approach && !b.withdrawing && !b.damageStage && d < 12;
      const dockHeading = b.from === 's' ? Math.PI : Math.PI / 2;
      const dockTurn = mooring ? Math.atan2(Math.sin(dockHeading - b.m.rotation.y), Math.cos(dockHeading - b.m.rotation.y)) : 0;
      if (d > 0.5) {
        const want = mooring ? dockHeading : Math.atan2(dx, dz), turn = Math.atan2(Math.sin(want - b.m.rotation.y), Math.cos(want - b.m.rotation.y));
        b.m.rotation.y += Math.max(-dt * 0.35, Math.min(dt * 0.35, turn));
        // 接舷の最後は櫓で横へ寄せる。旋回半径より近い所で回り続けない。
        const docking = d < 12;
        const advance = Math.min(d, sp * dt) * (docking ? 1 : Math.max(0, Math.cos(turn)));
        b.x += (docking ? dx / d : Math.sin(b.m.rotation.y)) * advance; b.z += (docking ? dz / d : Math.cos(b.m.rotation.y)) * advance; b.m.position.x = b.x; b.m.position.z = b.z;
        stopShipOverlap(rt, b);
      }
      else if (mooring && Math.abs(dockTurn) > 0.02) {
        b.m.rotation.y += Math.max(-dt * 0.35, Math.min(dt * 0.35, dockTurn));
        stopShipOverlap(rt, b);
      }
      else if (b.approach) { b.approach = null; b.t = b.dock; }
      // 大坂へ向かうのは荷船だけ。退いた小早を川口へ向き直らせない。
      else if (b.supply && b.withdrawing && F.bigSunk && !b.passed && !b.damageStage) { b.t.x = 430; b.t.z = 0; }
      else if (b.supply) {
        if (b.withdrawing) { b.landed = true; continue; }
        if (b.stopped || b.stopping) continue;
        if (b.supplyRouteIndex < b.supplyRoute.length) { b.t = b.supplyRoute[b.supplyRouteIndex++]; continue; }
        if (!b.passed) {
          b.passed = true; F.supplyPassed++;
          // 川口の奥へ見送る。自船の任務失敗だけを記録し、搬入の成否は断定しない。
          b.withdrawing = true; b.t.x = 430; b.t.z = 0;
          rt.objFail('supply');
          rt.say('物見', F.supplyPassed >= 2 ? `兵糧船が${F.supplyPassed}艘、持ち場を抜けたぞ！` : '兵糧船が一艘抜けた！　残る一艘は通すな', 4);
        }
      }
      else {
        if (b.damageStage) continue;
        if (b.withdrawing) continue;
        if (b.hold) { b.m.rotation.y += Math.sin(rt.t * 0.6 + b.x) * 0.04 * dt; continue; }   // 間合いで櫓を止め、波に揺れる
        b.landed = true;
        if (b.exit) for (const mouth of F.shipMouths) if (mouth.from === b.from && (b.from === 's' || Math.abs(mouth.z - b.exit.z) < 1)) mouth.solid.struct.opened = true;
        if (!b.ranged && !b.supply && !b.big && !b.withdrawing) {
          grapple(rt, b.exit.x, b.exit.z); b.nextBoard = rt.t + 2;
          const notice = b.from === 's' ? 'southHookSeen' : 'westHookSeen';
      if (!F[notice]) { F[notice] = true; rt.say('物見', b.from === 's' ? '艫に鉤縄！　敵が乗り込むぞ！' : '西の船べりに鉤縄！　敵が乗り込むぞ！', 3); }
        }

      }
    }
    // 通常の沈没処理の後で姿勢を決め、退場後も逆向きに起こさない。
    // 崩れた大将船：十二秒かけて西へ傾き、舷まで沈む。陣幕と大将旗も一緒に傾く
    if (F.bigSunk && F.big?.m) {
      const k = Math.min(1, (rt.t - (F.flagshipHitAt ?? rt.t)) / 12), e = k * (2 - k);
      F.big.m.rotation.z = -0.32 * e; F.big.m.position.y = -0.45 * e;
    }
    // 漂流・沈下した船から炎と煙を置き去りにしない。退場後は海上の火を消す。
    if (F.bigFire && F.big?.m) {
      const f = F.bigFire, b = F.big;
      if (!b.alive) {
        rt.world.removeFire(f); F.bigFire = null;
      } else {
        f.x = b.m.position.x - 2.2 * Math.sin(b.m.rotation.z); f.z = b.m.position.z;
        f.base = b.m.position.y + 2.2 * Math.cos(b.m.rotation.z) + f.size * 0.35;
        if (f.flame) f.flame.position.set(f.x, f.base, f.z);
        if (f.inner) f.inner.position.set(f.x, f.base - f.size * 0.08, f.z);
        if (f.glow) { f.glow.position.x = f.x; f.glow.position.z = f.z; }
        rt.world.moveSmokeColumn?.(f.smoke, f.x, f.base + f.size * 0.5, f.z);
      }
    }
    // 毛利の船は、大筒・消火・甲板防衛の間は途切れず寄せてくる
    if (F.step >= 1 && F.step <= 4 && !F.bigSunk && rt.t > (F.nextBoat || 1e9)) {
      // 10/31 一艘ずつの順番待ちにしない。乗り口が空いたら、まとめて一斉に寄せる。
      // 大将船を狙う段（4）は、砲を撃つ間を残すため一艘ずつのまま。
      // 11/18 持ち主（act bot 段4の討ち取り0）：段4の本人は西の大筒（z=0）に張り付く。寄せる小早は大筒の前の口へ先に着ける
      if (F.step === 4) { F.nextBoat = rt.t + 14; if (!this.launch(rt, 'w', 0)) this.launch(rt, 's'); }
      else { F.nextBoat = rt.t + 20; this.surge(rt); }
    }
    // 遠くの船団がゆれる
    shipInstBegin(F);
    if (!(F._crewLodT > rt.t)) {
      F._crewLodT = rt.t + 0.5;
      for (const b of F.far) crewLod(b, rt.camera, rt.scene.fog, rt.t);
      for (const b of F.mass || []) crewLod(b, rt.camera, rt.scene.fog, rt.t);
      for (const b of F.seaShips || []) if (b.m) crewLod(b.m, rt.camera, rt.scene.fog, rt.t);
    }
    for (let i = 0; i < F.far.length; i++) {
      const b = F.far[i];
      if (b.userData.departed) { if (b.userData.farCut) shipFarCut(b, false); continue; }
      floatShip(b, motionT, !S.reduceMotion);
      // 画質「低」：50m より先の沖の舟は、櫂・乗員・旗・波を描かない（数画素の細部。船体と帆は残す）
      shipFarCut(b, false && rt.camera && Math.hypot(b.position.x - rt.camera.position.x, b.position.z - rt.camera.position.z) > 50);
      if (F.bigSunk) {
        if (b.position.z >= 180) b.userData.mouthLeg = true;
        // 11/18 クラウド持ち主：三十六艘が (-45,180) の一点へ集まり重なっていた。六列の船列のまま下がる（一艘ずつ行き先をずらす）。
        const ox = (i % 6 - 2.5) * 14, oz = Math.floor(i / 6) * 12;
        const dx = (b.userData.mouthLeg ? 430 : -45 + ox) - b.position.x;
        const dz = (b.userData.mouthLeg ? oz - 30 : 180 + oz) - b.position.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.5) {
          const move = Math.min(d, dt * 5);
          b.position.x += dx / d * move; b.position.z += dz / d * move;
          const turn = Math.atan2(Math.sin(Math.atan2(dx, dz) - b.rotation.y), Math.cos(Math.atan2(dx, dz) - b.rotation.y));
          b.rotation.y += Math.max(-dt * 0.5, Math.min(dt * 0.5, turn));
        } else b.userData.mouthLeg = true;
      }
      else if (F.step >= 1 && i % 6 !== 0) {
        // 後続も沖で止めず、接舷待ちの位置へ櫓で寄せる。船・兵を増やさない。
        const dx = -38 - Math.floor(i / 9) * 12 - (i % 3) * 6 - b.position.x;
        const dz = (Math.floor(i / 3) % 3 - 1) * 18 - b.position.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.5) {
          const move = Math.min(d, dt * 4);
          b.position.x += dx / d * move; b.position.z += dz / d * move;
          b.rotation.y = Math.atan2(dx, dz);
        }
      }
      shipInstPut(rt, F, b);
    }
    shipInstEnd(F);
    for (const b of F.mass) {
      floatShip(b, motionT, !S.reduceMotion);
      if (F.bigSunk) {   // 大将船が崩れたら、沖の船団も櫓を返して南の木津浦の方へ下がる（信長公記「木津浦へ追上」）
        // 11/18 クラウド持ち主（⑥写真「勝ちの締めが空の海だけ」）：五十四艘が一点 (-60,300)＝霧の際へ集まり、一つの山に重なって消えていた。
        //   一艘ずつ今の並びのまま沖へ二十歩・南（木津浦）へ四十五歩下がり、弧を崩さず霞（fogFar 360）の手前で櫓を止める（船の間は三十歩を保つ）。
        if (!b.userData.retT) {
          const ox = b.position.x + 30, oz = b.position.z - 30, ol = Math.hypot(ox, oz) || 1;
          b.userData.retT = { x: b.position.x + ox / ol * 20, z: b.position.z + oz / ol * 20 + 45 };
        }
        const dx = b.userData.retT.x - b.position.x, dz = b.userData.retT.z - b.position.z, d = Math.hypot(dx, dz);
        if (d > 1) {
          const turn = Math.atan2(Math.sin(Math.atan2(dx, dz) - b.rotation.y), Math.cos(Math.atan2(dx, dz) - b.rotation.y));
          b.rotation.y += Math.max(-dt * 0.4, Math.min(dt * 0.4, turn));
          const mv = Math.min(d, dt * 4) * Math.max(0, Math.cos(turn));
          b.position.x += Math.sin(b.rotation.y) * mv; b.position.z += Math.cos(b.rotation.y) * mv;
        }
      } else if (b.userData.home) seaKeep(b, b.userData.home, dt);
    }
    for (let i = 0; i < F.escorts.length; i++) {
      const e = F.escorts[i];
      if (i === 2 && !e.group.routed && F.step >= 1 && F.step <= 4 && !F.bigSunk) {
        if (!e.sortie && rt.t >= (e.nextSortie || 35)) { e.sortie = true; e.t.x = e.homeX - 55; e.t.z = e.homeZ + 28; }
        if (e.sortie && shipMove(e, dt, 1.4)) {
          if (e.t.x !== e.homeX) { e.t.x = e.homeX; e.t.z = e.homeZ; }
          else { e.sortie = false; e.nextSortie = rt.t + 12; }
        }
      } else if (e.sortie && F.step === 6 && !F.kzYoin && !e.group.routed) {
        // 兵糧船を追う下知の行き先を保つ。次のコマで帰航先へ上書きしない。
        shipMove(e, dt, 1.4);
      } else if (e.sortie) { e.t.x = e.homeX; e.t.z = e.homeZ; if (shipMove(e, dt, 1.4)) e.sortie = false; }
      floatShip(e.m, motionT, e.sortie && !S.reduceMotion, true);
    }
    if (F.whiteShip) floatShip(F.whiteShip, motionT, false, true);
    for (const b of F.seaShips) {
      // 11/19 係 army-05：本物の乗員を乗せた沖の船団（F.mass から移した舟）。留まり、大将船が崩れたら mass と同じに沖へ下がる
      if (b.kzMass) {
        floatShip(b.m, motionT, !S.reduceMotion);
        if (F.bigSunk) {
          if (!b.retSet) { b.retSet = true; const ox = b.x + 30, oz = b.z - 30, ol = Math.hypot(ox, oz) || 1; b.t = { x: b.x + ox / ol * 20, z: b.z + oz / ol * 20 + 45 }; }
          shipMove(b, dt, 4);
        } else shipMove(b, dt, 0.9);
      }
      if (b.support) floatShip(b.m, motionT, false);
      if (b.picket) {
        floatShip(b.m, motionT, !S.reduceMotion);
        // 乗員が半ばを割った舟は沖へ退く（一艘ずつ剥がれる）。退いた舟は描くだけに戻す
        if (!b.withdrawing && b.group && (b.group.routed || aliveUnder(b.group.units, 4) || F.bigSunk || F.step >= 3 && (F.pickets.indexOf(b) % 2 || rt.t - F.stepT > 20) || F.step >= 4)) {
          b.withdrawing = true; b.group.order = 'retreat';
          for (const u of b.group.units) if (u.alive) { u.fleeing = true; }
        }
        if (b.withdrawing) { const dx = b.m.position.x - 0, dz = b.m.position.z - 0, l = Math.hypot(dx, dz) || 1; if (l < 140) { b.m.position.x += dx / l * dt * 3; b.m.position.z += dz / l * dt * 3; b.x = b.m.position.x; b.z = b.m.position.z; } }
      }
      if (b.ranged && (b.group.routed || F.bigSunk) && !b.withdrawing) { b.withdrawing = true; b.landed = false; b.t.x = F.bigSunk ? -45 : -150; b.t.z = F.bigSunk ? 180 : 130; }
      // 11/18 20:30 クラウド持ち主（act bot「崩れた部隊が、また戦っている」④）：鉄砲・弓の舟に侍を混ぜてから、崩れて退く舟の槍の乗り手が斬り合いを続けた。
      //   崩れた舟の乗り手は、見張りの舟と同じく退き（得物を下ろす）に揃える
      if (b.ranged && b.group?.routed && b.withdrawing && !b.kzRoutFled) {
        b.kzRoutFled = true; b.group.order = 'retreat';
        for (const u of b.group.units) if (u.alive) { u.fleeing = true; u.target = null; u.atk = null; u.swing = null; }
      }
      syncShipCrew(rt, b);
    }
    kzParkTick(rt);
    // 11/22 クラウド持ち主（act bot 287秒 board「崩れた部隊が、また戦っている」★ 二回・名の無い組）：舟の組だけ一秒おきに見直していたので、
    //   名の無い組や見直しの間に狙いを拾い直す者が残った。崩れた組は毎コマ、狙いを持った者を退く側へ戻す（崩れた組だけ見るので軽い）
    for (const g of rt.army.groups) if (g.routed && g.count > 0) for (const u of g.units) if (u.alive && !u.dying && !u.isPlayer && !u.fleeing && (u.target || u.atk)) { u.fleeing = true; u.target = null; u.atk = null; u.swing = null; }
    // 近い船団と同じく、南（＋z）の木津浦へ退く。北の川口へ進ませない。
    if (F.bigSunk) { F.distantFleet.position.x += dt * 2; F.distantFleet.position.z += dt * 2; }
    else seaKeep(F.distantFleet, F.distantFleet.userData.home || (F.distantFleet.userData.home = { x: 0, z: 24 }), dt);
    if (F.step === 0 && KZ_OPEN.tick(rt, dt, F.kzCtx || (F.kzCtx = this.kzCtx(rt)))) { this.cannons(rt); return; }
    const elapsed = rt.t - F.stepT;
    if (rt.t >= F.noticeAt) {
      F.noticeAt = rt.t + 1;
      // 狭い甲板に矢の林を残さない。飛ぶ矢と人・船べりに刺さる矢はそのまま。
      let deckArrows = 0;
      for (let i = rt.army.arrows.length - 1; i >= 0; i--) {
        const a = rt.army.arrows[i];
        if (!a.stuck || !a.groundPinned || a.parent || a.support || Math.abs(a.pos.y - DECK.y) > 0.3 ||
            a.pos.x < DECK.x0 || a.pos.x > DECK.x1 || a.pos.z < DECK.z0 || a.pos.z > DECK.z1) continue;
        a.life = Math.min(a.life, ++deckArrows > 12 ? 0 : 18);
      }
      // 深手になる前に教える。既存の一秒の確認と字幕枠を使い、兵も札も増やさない。
      const p = rt.player, u = p.u;
      // 自動の遊び手が敵を迎える距離でも、札だけ大筒へ向かわせない。
      // 一斉射の機会に、甲板の反対側の敵まで追わせない。届く敵への構えは保つ。
      const nearbyThreat = nearestDeckThreat(rt, u,
        F.step === 4 && !F.bigSunk ? F.cannonGuard ? 4.5 : 3.5 : F.cannonGuard ? 8 : 6);
      // 槍の届く敵を迎える間は、屋形の裏への救援案内を畳む。
      // 屋形が危ない間は槍の届く敵だけ先に迎え、救援の印を早く戻す。
      const closeThreat = nearbyThreat && Math.hypot(nearbyThreat.pos.x - u.pos.x, nearbyThreat.pos.z - u.pos.z) < (F.roofDanger ? 2.4 : 3.5);
      // 12/05 16:50 クラウド 木津川口の持ち主：目の前の敵が始まった秒を持つ（段の前から続く斬り合いで段の札を消さないため）
      if (!closeThreat) F.kzCloseT = null; else if (F.kzCloseT == null) F.kzCloseT = rt.t;
      for (const m of rt.markers) if (m.id === 'kuki') {
        // 12/27 09:35 UTC クラウド 第二次木津川口の一時間の持ち主（台帳 17958 の未・描く遊び手が⑥兵糧船の段 726秒で「屋形を敵に奪われた」）：
        //   大将船を沈めた後（bigSunk は⑤⑥の間ずっと立つ）と⑤は屋形の前へのピンを畳んでいたが、奪われの負け（三十二秒）は⑤⑥にも掛かる。
        //   屋形が押されている間（roofDanger）だけは⑤⑥でもピンを出す（兵・刻限・負けの決まりは同じ・?k1227kzrg=0 で前）
        const roofPin = K1227KZRG && !!F.roofDanger;
        const noGuide = !F.kukiDanger || !!closeThreat || F.step === 2 || !roofPin && (F.step === 5 || !!F.bigSunk);
        if (m.noGuide !== noGuide) { m.noGuide = noGuide; if (rt.missionGuide) rt.missionGuide.scan = 0; }
      }
      if (!rt.over && !F.ending && F.step !== 2 && u.alive && !p.guard &&
          !(u.wounds?.bleed > 0.0001) && !p.treatmentReady && !p.treating &&
          (!F.guardTipShown || u.hp <= u.maxHp * 0.6) && rt.t >= (F.guardTipAt || 0) &&
          nearbyThreat && Math.hypot(nearbyThreat.pos.x - u.pos.x, nearbyThreat.pos.z - u.pos.z) <= 4.5) {
        const word = '敵の一撃をしのぎ、隙を突け';
        if (noticeReady(rt, word) && rt.hud.say('', word, 4, true)) {
          F.guardTipShown = true; F.guardTipAt = rt.t + 30;
        }
      }
      if (F.bigSunk) for (const groups of [F.boarders, F.small]) for (const g of groups || []) {
        if (g.flagshipHeard) continue;
        const c = g.center(), b = F.big;
        if (Math.hypot(c.x - b.x, c.z - b.z) < 75 && !rt.army.wallBetween(c, -1, b)) { g.flagshipHeard = true; g.morale = Math.max(0, g.morale - 20); }
      }
      if (F.step === 1 || F.step === 4 && !F.bigSunk || kzSupplyGuns(F)) for (const c of F.guns) { const b = cannonTarget(F, c); c.aimHint = b ? aimWord(b, c) : '筒の向く先へ寄る船を狙え'; }
      if (F.step === 1 || F.step === 4 && !F.bigSunk || kzSupplyGuns(F)) {
        // 迎撃では六〜八メートル、一斉射では三・五〜四・五メートルで切り替える。
        // 戻す距離に余白を持たせ、任務の札の行き来を抑える。
        const guarding = !!nearbyThreat;
        F.cannonGuard = guarding;
        // 行き先の距離は大筒まで。射撃の目安は敵船までと明記する。
        // 玉込めや敵船の移動で、向かっている大筒を別の筒へ替えない。
        // 三門とも操作でき、大筒衆の援護は撃てる筒から行う。
        const c = F.cannonPost || F.guns[1];
        F.cannonPost = c;
        const b = cannonTarget(F, c);
        // 玉込め中も持ち場への印は残す。未到着の者を案内無しで見張りに留めない。
        const guideBlocked = guarding || !!F.kukiDanger;
        for (const m of rt.markers) if (/^g[0-2]$/.test(m.id)) m.noGuide = guideBlocked;
        for (const gun of F.guns) if (gun.interact) gun.interact.r = KZ_ANY && kzBtnOn(F) ? KZ_BTN_R : F.step === 1 || F.step === 4 || kzSupplyGuns(F) ? 2.6 : 0;
        if (F.cannonGuideBlocked !== guideBlocked) {
          F.cannonGuideBlocked = guideBlocked;
          if (rt.missionGuide) rt.missionGuide.scan = 0;
        }
        // 屋形の脇にいる時は移動を先に示す。持ち場へ着いてから待機の札にする。
        // 11/19 07:20 クラウド持ち主（act bot の任務の流れ 46〜86秒：「玉込め中」と「大筒へ進め」「屋形の脇から前へ回れ」が一秒ごとに入れ替わった）：
        //   玉込めの間は撃てないので、持ち場の六m 内なら「玉込め中」のまま。寄る札へ替える時だけ四〜六秒保ち、着いた札・危急の札はすぐ出す。
        // 12/05 12:30 クラウド 木津川口の持ち主（act bot の任務の流れ 60〜65秒：「玉込め中」→64秒「屋形の脇から前へ回れ」→65秒「玉込め中」と一秒で戻った）：
        //   玉込め中の札を出している間は、離れたと見る距離に二・五m の余白を持たせる（撃つ札の 2.6m は変えない）
        const atReload = F.cannonGuardStep === F.step && /^玉込め中/.test(F.cannonTask || '');
        // 12/05 14:40 同（journey_trace 369〜387秒：持ち場の縁で「船べりの大筒へ進め」と「西の大筒へ。敵船を待て」が一〜六秒ごとに替わった）：
        //   持ち場の待つ札・撃つ札を出している間は、離れたと見る距離を四m に（着いたと見る 2.6m と押せる輪は変えない）
        const atPost = F.cannonGuardStep === F.step && F.cannonCalm && /^西の大筒/.test(F.cannonTask || '');
        const awayR = rt.t < c.cd ? atReload ? 8.5 : 6 : atPost ? 4 : 2.6;
        const task0 = closeThreat ? closeGuardTask(F) : F.kukiDanger ? rescueTask(rt) : guarding ?
          deckGuardTask(nearbyThreat) : deckRouteDistance(u, c.post) > awayR ? cannonApproachTask(rt, c) :
          rt.t < c.cd ? '玉込め中。西の船べりを見張れ' : !b ? '西の大筒で寄る船を狙え' :
          Math.hypot(b.x - c.x, b.z - c.z) > KZ_RANGE ? '西の大筒で、近寄る船を狙え' : !cannonFacing(b, c) ?
            '西の大筒で、船の横腹を狙え' : F.step === 4 ? '西の大筒で大船の横腹を撃て' : F.step === 6 ? '西の大筒で大坂行きの兵糧船を止めよ' : '西の大筒で迫る敵船を撃て';
        const task = kzOneGuard(task0);
        // 大筒へ寄る札と撃つ札は、持ち場の縁で二三秒ごとに入れ替わった（11/9 見回り act）。急ぎでない入れ替えは四秒保つ。
        // 11/19 06:30 クラウド持ち主（act bot の任務の流れ：①の67〜78秒に「船べりの大筒へ進め」「屋形の脇から前へ回れ」「玉込め中」が一〜二秒ごとに入れ替わった）：
        //   玉込めの間に持ち場を離れると calm が偽になり、寄る札どうしの保ちが効かなかった→寄る札（持ち場から離れている間）は玉込め中でも保つ・寄る札どうしは六秒保つ（③の守りの札と同じ）
        const walk = /大筒へ進め|^屋形の/;
        const calm = !closeThreat && !F.kukiDanger && !guarding;
        // 11/19 07:40 クラウド持ち主（④の574〜591秒：「九鬼嘉隆が危ない」「九鬼嘉隆を守れ」「屋形の脇で九鬼嘉隆を守れ」「大筒へ進め」「目の前の敵へ」が一秒ごとに替わった）：
        //   同じ危急どうし（九鬼の危急どうし・目の前の敵どうし）は三秒保つ・危急から寄る札へ戻る時も三秒保つ。危急へ替わる時と九鬼の危急の始まりはすぐ出す。
        const pt = rt.t - (F.cannonTaskT || 0);
        // 12/05 クラウド 木津川口の持ち主（act bot の任務の流れ 35秒：「法螺貝の合図。…敵船を払え」が同じ秒に「西の大筒で迫る敵船を撃て」へ替わり、段の札が読めなかった）：
        //   段の始まり（stepT）から四秒は、寄る札だけでなく撃つ・待つ札も出さず段の札を見せる。危急の札はすぐ出す
        // 12/05 14:50 同（journey_trace 335秒：④の段の札が同じ秒に「九鬼嘉隆を守れ」へ上書きされた。九鬼の危急は③から続いていた）：
        //   段の前から続く九鬼の危急では、段の札を三秒見せる（新しく始まった危急・目の前の敵はすぐ出す）
        const oldKuki = !closeThreat && !!F.kukiDanger && (F.kukiDangerT ?? 0) < (F.stepT ?? 0);
        // 12/05 16:50 同（journey_trace 335→336秒：④の段の札「西の大筒で近い大船の横腹を撃て」が一秒で「九鬼嘉隆を守れ。敵の隙に突け」に替わった。
        //   目の前の敵は③から続いていた）→ 段の前から続く目の前の敵でも、段の札を三秒見せる（段の後に寄った敵はすぐ出す）
        const oldClose = !!closeThreat && F.kzCloseT != null && F.kzCloseT < (F.stepT ?? 0);
        const stageCard = (calm ? rt.t - F.stepT < 4 : (oldKuki || oldClose) && rt.t - F.stepT < 3) && F.cannonGuardStep !== F.step && F.stepT != null && F.stepT > (F.cannonTaskT ?? -1);
        //   12/05 12:45 同（余白を持たせても 74→75秒に同じ入れ替えが残った：屋形の脇の道の長さが一歩で跳ぶ）→ 玉込め中の札から寄る札へは、離れたまま二秒続いた時だけ替える
        //   12/05 14:50 同（45→46秒：撃つ札から寄る札へ一秒で替わって戻った）→ 持ち場の待つ・撃つ札からも、離れたまま二秒続いた時だけ寄る札へ
        if (!((atReload || atPost) && calm && walk.test(task))) F.kzAwayT = null; else if (F.kzAwayT == null) F.kzAwayT = rt.t;
        const awayWait = F.kzAwayT != null && rt.t - F.kzAwayT < 2;
        // 12/05 14:40 同（journey_trace 493〜501秒：「構えよ」と「船が近寄るのを待て」「玉込め中」が一秒ごとに替わった）：危急から待つ・撃つ札へ戻る時も三秒保つ
        // 12/05 14:45 同（journey_trace 528→529秒：後半の場面の札「舷に斬り込む毛利の水夫を討て」が一秒で「西の大筒へ。敵船を待て」に替わった）：
        //   ほかの所から出た任務の札は、急ぎでない間は四秒見せてから大筒の札へ戻す
        //   （続きの段の札は b_depth.js の 'dp' で出るので、'main' と 'dp' の新しい方を見る）
        let mainObj = null;
        for (const o of rt.objectives) if ((o.id === 'main' || o.id === 'dp') && !o.state && (!mainObj || (o.t ?? -9) > (mainObj.t ?? -9))) mainObj = o;
        const extCard = calm && !!mainObj && mainObj.text !== rt.plainOps(F.cannonTask || '') && rt.t - (mainObj.t ?? -9) < 4;
        const hold = stageCard || awayWait || extCard || F.cannonGuardStep === F.step && (calm ?
          (walk.test(task) || !F.cannonCalm) && pt < (F.cannonCalm ? walk.test(F.cannonTask || '') ? 6 : 4 : 3) :
          !F.cannonCalm && (!!F.kukiDanger === !!F.cannonKuki || !F.kukiDanger ||
            // 12/05 17:40 同（journey_trace 85→86秒：九鬼の危急が一秒切れて戻り「海へ突き落とせ」が一秒で「九鬼嘉隆を守れ」に替わった）：
            //   切れて六秒内に戻った九鬼の危急は新しい始まりと見ず、危急どうしの三秒保ちに入れる
            rt.t - (F.kukiOffT ?? -99) < 6) && pt < 5);
        // 12/05 20:40 クラウド 木津川口の持ち主（act bot の任務の流れ 137〜148秒：①の段で「屋形の前の敵を突け」「九鬼嘉隆を守れ。敵の隙に突け」
        //   「目の前の敵へ向き」が一〜三秒ごとに五度替わった）→ ①④の大筒の段でも、危急どうしの入れ替えは五秒保つ（③の守りの札は六秒。
        //   平時から危急へ・九鬼の危急の始まりはすぐ出す）
        // 11/19 07:50 クラウド持ち主（act bot 540秒・691秒：段の始まりの任務の札が同じコマで「屋形の脇から前へ回れ」に替わり、段の目当てが読めなかった）：
        //   段が替わった時の寄る札は、段の札を四秒見せてから出す（危急・着いた札はすぐ）。
        if (F.cannonGuardStep !== F.step && calm && walk.test(task) && F.cannonGuardStep !== undefined) {
          F.cannonTask = ''; F.cannonGuardStep = F.step; F.cannonTaskT = rt.t; F.cannonCalm = true; F.cannonKuki = false;
        } else if ((F.cannonTask !== task || F.cannonGuardStep !== F.step) && !hold) {
          F.cannonTask = task; F.cannonGuardStep = F.step; F.cannonTaskT = rt.t; F.cannonCalm = calm; F.cannonKuki = !!F.kukiDanger;
          if (!K1212KZ) rt.obj('main', task, 'main');
          if (!guarding && !F.kukiDanger && rt.t < c.cd) {
            // 11/6 fixc0823（critic60「①の段で乗り込みの下知」）：段に合う見張りだけを言う。
            const word = F.step === 6 ? '弾を込めるぞ。兵糧船を見張れ' : F.step === 4 ? '弾を込めるぞ。大船を見張れ' : F.step >= 3 ? '弾を込めるぞ。乗り口を見張れ' : '弾を込めるぞ。次の小早を見張れ';
            if (noticeReady(rt, word, 90)) rt.say('大筒の者', word, 3);
          }
        }
        rt.objProgress('main', closeThreat ? F.kukiDanger ? '敵の隙を突き、九鬼嘉隆を守れ' : '敵を退け、西の大筒へ戻れ' : F.kukiDanger ? F.roofDanger ? '屋形の脇を通り、前の敵を押し返せ' : '屋形の脇を通り、九鬼嘉隆を守れ' : guarding ? '敵を退け、西の大筒へ戻れ' : rt.t < c.cd ? `玉込めあと${Math.ceil(c.cd - rt.t)}秒。西の船べりを見張れ` : b ?
          deckRouteDistance(u, c.post) > 2.6 ? '甲板の印をたどり、大筒の持ち場へ' :
          `敵船まで約${Math.round(Math.hypot(b.x - c.x, b.z - c.z))}歩。${aimWord(b, c)}` : F.step === 1 ? '寄る小早を狙え。西の船べりを見張れ' : F.step === 6 ? '俵を積んだ兵糧船を狙え' : '大船の横腹を狙え。西の船べりを見張れ');
      }
      if (F.step === 3) {
        // 乗り口の段も、大将の危険と目の前の戦いを任務の一行へ反映する。
        // 下の補足は携帯では畳まれるため、そこだけで戻れと命じない。
        const boat = nextBoardingBoat(rt);
        if (boat) {
          F.guardWest = boat.from !== 's';
          F.guardPost.x = boat.exit.x + (F.guardWest ? 2 : 0);
          F.guardPost.z = boat.exit.z - (F.guardWest ? 0 : 2);
        }
        const mode = closeThreat ? 'close' : F.kukiDanger ? F.roofDanger ? 'roof' : 'kuki' : nearbyThreat ? 'fight' : boat ? F.guardWest ? 'west' : 'south' : 'watch';
        const post = F.guardWest ? '西' : '南';
        const task0 = mode === 'close' ? closeGuardTask(F) : mode === 'roof' || mode === 'kuki' ? rescueTask(rt) : mode === 'fight' ? deckGuardTask(nearbyThreat) :
          mode === 'watch' ? '甲板を守り、次の敵船を見張れ' : boardingApproachTask(rt, post);
        const task = kzOneGuard(task0);
        // 危ない時の札が一二秒ごとに入れ替わった（11/18 描かずの通し 233〜344秒）。守りの札どうしの入れ替えは三秒保つ。
        const urgent = /^(close|roof|kuki|fight)$/;
        // 11/19 クラウド持ち主（journey_trace 330〜476秒：三秒では「九鬼を守れ」「屋形の前で構えよ」「目の前の敵へ」が三秒ごとに替わり右上がちらつく）：
        //   守りの札どうしは六秒保つ。九鬼・屋形の危急へ替わる時だけはすぐ出す。
        // 12/05 15:45 クラウド 木津川口の持ち主（act bot の任務の流れ 274〜294秒：九鬼の危急の続く間に「九鬼嘉隆が危ない。脇を戻れ」と
        //   「九鬼嘉隆を守れ。敵の隙に突け」が六秒・二秒ごとに入れ替わった。目の前の敵の札（close）から九鬼の札へ戻る時も「危急の始まり」と見てすぐ出していた）
        //   → 九鬼・屋形の危急の札をすぐ出すのは、前の札が危急の外で出た時だけ。危急の中の close から戻る時は守りの札どうしと同じく六秒保つ
        const rescue = /^(roof|kuki)$/, kukiBack = rt.t - (F.kukiOffT ?? -99) < 6,
          toRescue = rescue.test(mode) && !rescue.test(F.boardGuideMode || '') && !F.boardKuki && !kukiBack;
        // 12/05 17:45 同（journey_trace 265→266秒：「屋形の前の敵を突け」が一秒で「屋形の脇で九鬼嘉隆を守れ」に替わった。九鬼の危急が一秒切れて戻っただけ）：
        //   切れて六秒内に戻った危急は始まりと見ず、守りの札を三秒保ってから出す
        // 11/19 07:40 クラウド持ち主（③の291〜321秒：寄る札の言い換え・南と西・「目の前の敵へ」から寄る札へが一〜二秒ごとに九度替わった）：
        //   寄る札どうしは五秒・目の前の敵から寄る札へ戻る時は三秒保つ。守りの札へ替わる時と、見張りから新しい舟へ替わる時はすぐ出す。
        const prevMode = F.boardGuideMode || '', toUrgent = urgent.test(mode) && !urgent.test(prevMode);
        // 12/05 クラウド 木津川口の持ち主（act bot の任務の流れ 245〜265秒：段の札「敵の陣太鼓が早打ち…」が一秒で寄る札に替わり、
        //   その後も「構えよ」と「乗り口へ寄せ」が二〜三秒ごとに替わった）：段の始まりの四秒は段の札を保つ（危急はすぐ）・危急から寄る札へ戻る時は五秒保つ
        // 12/05 12:40 同（act bot 245→246秒：段の札が一秒で「屋形の前で構えよ」に替わった）：甲板の遠めの敵（fight）では段の札を破らない。目の前の敵・九鬼と屋形の危急だけすぐ出す
        // 12/05 16:55 同（journey_trace 210→211秒：段の札「敵の陣太鼓が早打ち…」が一秒で「屋形の前で九鬼嘉隆を守れ」に替わった。九鬼の危急は②から続いていた）
        //   → 段の前から続く目の前の敵・九鬼と屋形の危急でも、段の札を三秒見せる（段の後に始まった危急はすぐ出す）
        const oldUrgent = mode === 'close' ? F.kzCloseT != null && F.kzCloseT < (F.stepT ?? 0) :
          /^(roof|kuki)$/.test(mode) && (F.kukiDangerT ?? 0) < (F.stepT ?? 0);
        const stageCard = (!/^(close|roof|kuki)$/.test(mode) ? rt.t - F.stepT < 4 : oldUrgent && rt.t - F.stepT < 3) && F.stepT != null && (F.boardTaskT ?? -1) < F.stepT;
        // 12/05 15:55 クラウド 木津川口の持ち主（act bot の任務の流れ 294〜305秒・316〜323秒：「組を南の乗り口へ寄せ」「屋形の脇から前へ回れ」と
        //   「九鬼嘉隆を守れ。敵の隙に突け」「目の前の敵へ」が一秒で戻った。守りの札の五秒が過ぎた刻に一瞬だけ敵が離れ、寄る札へ替えた次の秒に敵が戻っていた）
        //   → 守りの札から寄る札へは、敵が離れたまま二秒続いた時だけ替える。寄る札を出して三秒の内は、目の前の敵の札へもすぐには戻さない（九鬼・屋形の危急の始まりはすぐ）
        if (urgent.test(mode) || !urgent.test(prevMode)) F.boardCalmT = null; else if (F.boardCalmT == null) F.boardCalmT = rt.t;
        const calmWait = F.boardCalmT != null && rt.t - F.boardCalmT < 2;
        const pt = rt.t - (F.boardTaskT || 0);
        const hold = stageCard || calmWait || !toRescue && prevMode !== 'watch' && F.boardTask &&
          pt < (toUrgent || kukiBack && rescue.test(mode) ? 3 : 10);   // kaito_play_1211 の19：札が五秒ごとに入れ替わり何をするか読めない。危急でない替わりは十秒保つ
        if ((F.boardGuideMode !== mode || F.boardTask !== task) && !hold) {
          F.boardGuideMode = mode;
          F.boardTask = task; F.boardTaskT = rt.t; F.boardKuki = !!F.kukiDanger;
          if (!K1212KZ) rt.obj('main', task, 'main');
          if (mode === 'west' || mode === 'south') {
            // 物見の声も同じ文を続けない。言い回しを替え、三十秒あける（11/6 fix4）。
            const words = [`${post}に小舟！　乗り口で迎えよ`, `${post}の乗り口に小早じゃ！　槍を揃えよ`, `${post}から小早が来るぞ！`];
            if (noticeReady(rt, 'lookout-boat', 60)) rt.say('物見', words[(F.lookoutCalls = (F.lookoutCalls || 0) + 1) % words.length], 3);
          }
        }
        for (const m of rt.markers) if (m.id === 'guard') m.noGuide = !!nearbyThreat || F.kukiDanger;
        if (rt.missionGuide) rt.missionGuide.scan = 0;
        rt.objProgress('main', closeThreat ? '敵の隙を突き、屋形を守れ' : F.kukiDanger ? F.roofDanger ? '屋形の脇を通り、前の敵を押し返せ' : '屋形の脇を通り、九鬼嘉隆を守れ' : nearbyThreat ?
          '甲板の敵を退け、乗り口を守れ' : `敵を${F.deckRepelled - F.boardRepelledStart}人退けた。南と西の乗り口を守れ`);
      }
      // 命中直後の八秒も、待機の下知で目の前の残敵を見落とさせない。
      if (F.step === 4 && F.bigSunk || F.step === 5) {
        let remaining = 0;
        for (const u of deckFoes(rt)) if (deckEnemy(u)) remaining++;
        // 音の説明は九鬼の声に残し、横持ちの札には今する事を短く載せる。
        const task = remaining ? '甲板に残る敵を退けよ' : '甲板を守り、退く敵船を見張れ';
        // 12/05 12:55 クラウド 木津川口の持ち主（journey_trace：387秒「甲板に残る毛利の兵を討て」・395秒「敵の法螺貝と退き太鼓…」の段の札が一秒で「甲板に残る敵を退けよ」に替わった）
        //   → 段の札（命中・⑤の始まり）は四秒見せてから、残る敵の札へ替える
        if (F.withdrawStep !== F.step) { F.withdrawStep = F.step; F.withdrawTask = ''; F.withdrawT = rt.t; }
        if (F.withdrawTask !== task && rt.t - F.withdrawT >= 4) {
          // 12/12 t68：残る敵の有無で二つの札が行き来していた（522〜552秒に五回）。K1212KZ の時は一度だけ出し、後は下の補足（残る敵の数）で示す
          if (!K1212KZ || !F.withdrawTask) rt.obj('main', task, 'main');
          F.withdrawTask = task;
        }
        rt.objProgress('main', remaining ? `残る敵は${remaining}人。船を離れて追うな` :
          F.step === 4 ? '大船に命中。深追いせず、船を守れ' : '深追いせず、敵船が退くまで船べりを守れ');
      }
    }
    if ((F.step === 3 || F.step === 5 || F.bigSunk || F.roofDanger) && rt.t >= (F.postGuardAt || 0)) {
      F.postGuardAt = rt.t + 1;
      for (let i = 0; i < F.postGuards.length; i++) {
        const u = F.postGuards[i];
        if (!u.alive) continue;
        // 屋形が押されたら乗り口の六歩以内に縛らず、前の守りへ歩いて戻す。
        // 大将船を撃つ段でも同じ守りを続け、南の持ち場で待ち続けない。
        if (F.roofDanger) {
          u.shipPost.x = F.roofPost.x + (i % 3 - 1) * 1.2;
          u.shipPost.z = F.roofPost.z - 1.2 - Math.floor(i / 3) * 1.2;
          u.aiT = 0;
          continue;
        }
        // 南の乗り口は屋形脇の狭い通路。二人ずつ並び、三人目は後ろへ置く。
        // 横列を作ってから各人を壁際へ押すと、先頭二人の間が半歩以下になって重なる。
        // 11/18 20:40 クラウド持ち主（act bot「前へ進めない」671秒・(3, 8)→(4, 10)）：二人ずつの列が三m 幅の通路をふさぎ、乗り口へ向かう本人が列の後ろで止まった。
        //   本人が通路の手前にいる間は、守りは外の舷側へ一列に寄って道を開ける（人数は同じ）
        const Pp = rt.player.u.pos, laneOpen = !F.guardWest && Pp.x > CABIN.x1 - 0.6 && Pp.z > CABIN.z0 - 2 && Pp.z < F.guardPost.z - 1.2;
        const cols = F.guardWest ? Math.min(4, F.postGuards.length) : laneOpen ? 1 : Math.min(2, F.postGuards.length);
        const file = (i % cols) - (cols - 1) / 2, rank = Math.floor(i / cols);
        const centerX = laneOpen ? DECK.x1 - 0.6 : Math.max(CABIN.x1 + 0.5 + (cols - 1) * 0.6, Math.min(DECK.x1 - 0.5 - (cols - 1) * 0.6, F.guardPost.x));
        const centerZ = Math.max(-11.8 + (cols - 1) * 0.6, Math.min(11.8 - (cols - 1) * 0.6, F.guardPost.z));
        let x = F.guardWest ? F.guardPost.x + rank * 1.1 : centerX + file * 1.2;
        const z = F.guardWest ? centerZ + file * 1.2 : Math.max(-11.8, F.guardPost.z - rank * (laneOpen ? 0.9 : 1.1));
        if (z > CABIN.z0 - 0.3 && z < CABIN.z1 + 0.3 && Math.abs(x) < CABIN.x1 + 0.3) x = Math.sign(x || 1) * (CABIN.x1 + 0.3);
        u.shipPost.x = Math.max(DECK.x0 + 0.5, Math.min(DECK.x1 - 0.5, x));
        u.shipPost.z = z;
      }
    }
    // 迎撃・消火・乗り口防衛・一斉射を四〜七分へ。人数と新手は減らさない。
    // 退きを二十秒見せ、甲板の残敵を退けてから締める。七分の境でも達成済みの任務を敗北にしない。
    // 南の乗り口が退く舟で塞がっていても、殿の小早を出し直す。
    if (F.step === 5 && !F.kzRear && elapsed < 20 && rt.t >= F.kzRearRetryAt) {
      F.kzRearRetryAt = rt.t + 2;
      F.kzRear = this.launch(rt, 's', null, true);
      if (F.kzRear) rt.after(5, () => { if (rt.flags === F && F.step === 5 && !F.ending && !rt.over && rt.player.u.alive) rt.say('物見', '敵の小早が寄せるぞ！　南の乗り口を守れ！', 3); });
    }
    if (F.step === 5 && elapsed >= 20) {
      let contested = false;
      for (const u of deckFoes(rt)) if (deckEnemy(u)) { contested = true; break; }
      // 殿の小早が着いて乗り移り終えるまでは、兵糧船の段へ進めない（九十秒まで）。
      const rear = F.kzRear;
      if (rear && rear.alive && !rear.damageStage && !rear.withdrawing && rear.remaining > 0) {
        if (elapsed < 45) contested = true;
        else {
          // 接舷前に刻限を迎えた舟も引き返す。乗り手が戻る必要のある舟は既存の帰船待ちに任せる。
          rear.remaining = 0;
          if (rear.group) rear.group.reserveCount = 0;
          rear.withdrawing = true;
          rear.approach = null;
          if (!waitingForBoarders(rear)) { rear.landed = false; rear.t.x = -45; rear.t.z = 180; }
        }
      }
      // 11/9 二巡：甲板の端や屋根に残った敵（本人の槍が届かない所）が一人でもいると、退きの段のまま七分止まった。
      //   船団が退いて九十秒たてば、残兵にも退きの下知を渡し、既存の帰船経路へ戻す。
      if (contested && elapsed >= 45 && F.bigSunk) {   // 11/28 18時台（K652）六十→四十五秒
        for (const u of deckFoes(rt)) if (deckEnemy(u)) {
          // その場で消したり討死に数えず、歩いて板を渡る姿を残す。
          u.fleeing = true; u.target = null; u.atk = null; u.swing = null; u.bind = null;
          u.aiT = 0;
          const g = u.group;
          if (g) {
            g.order = 'retreat'; g.focus = null;
            if (g.boat) { g.boat.withdrawing = true; g.dest = g.boat.landing; }
          }
        }
        if (!F.deckLeft) rt.say('物見', '残る敵も小舟へ戻るぞ！　乗り口を守れ！', 3);
        F.deckLeft = true;
        contested = false;
      }
      // 大将船は味方の援護でも崩れる。再開時に以前の命中数が無くても、崩れた船を見届けた後は進める。
      if (!contested && F.bigSunk && F.doused >= 3 && rt.player.u.alive) {
        KZ_HYORO.start(rt, F.kzCtx || (F.kzCtx = this.kzCtx(rt))); return;   // 兵糧船の段（kizugawa/hyorobune.js）
      }
    }
    // 11/29 06:50 UTC クラウド 木津川口の持ち主（K582・流れ）：兵糧船の段の後すぐ余韻（勝鬨・見送れ）を出し、その後に続きの二段（舷の斬り込み・焼き船・oda_more2.js）で
    //   また斬り合っていた（描かずの流し：余韻 510〜540秒→勝ちの札 652秒）。勝鬨の後に戦が戻るのを止め、兵糧船→続きの二段→余韻→勝ちの順にする（win の中で余韻を始める）
    if (F.step === 6 && !F.kzYoin && KZ_HYORO.tick(rt, dt, F.kzCtx || (F.kzCtx = this.kzCtx(rt)))) { this.win(rt); return; }
    kzGyakuTick(rt, this);   // 12/19 海の逆寄せ（kzGyakuHold）
    KZ_YOIN.clampField(rt);   // 11/21 持ち主：戦の間ずっと場の端の内へ（kizugawa/yoin.js）
    if (F.kzYoin && KZ_YOIN.tick(rt)) { this.win(rt); return; }   // 余韻の三十秒の後に締める（kizugawa/yoin.js）
    // 目標を果たす前も、経過時間だけでは持ち場を失った事にしない。
    // 消火の援護・大筒の援護・残兵の帰船を各段で進め、未達成の目標は続けられるようにする。
    if (F.step === 1) {
      // 大筒へ来て待った者も、持ち場を守る行動として拾う。
      if (!F.cannonAttended && rt.player.u.alive && Math.abs(rt.player.u.pos.y - DECK.y) < 0.5) for (const c of F.guns) {
        if (deckRouteDistance(rt.player.u, c.post) <= 2.6) { F.cannonAttended = true; break; }
      }
      if (KZ_HOU.tick(rt, F.kzCtx || (F.kzCtx = this.kzCtx(rt)), elapsed)) { this.fires(rt); return; }   // ①の長さと中ほどの出来事（kizugawa/hougeki.js）
      // 百秒を過ぎたら、大筒の持ち場へ来た者や戦う者を大筒衆が助ける。
      if (K1226KZHO && !F.pk && !F.cannonAttended && elapsed >= 300) { this.lose(rt, '大筒の持ち場を空け、小早に寄せられた。持ち場を立て直せ！'); return; }
      if (elapsed >= 100 && (F.pf1 || F.pk || F.cannonAttended || !K1226KZHO && elapsed >= 180)) {
        // 命中数だけを足さず、射程・玉込め・命中後の船の損傷まで同じ砲撃を通す。
        // 込め手が離れた筒しか使えない時も、時間がたてば水夫が援護に入る。
        { const i = supportGun(rt, false, elapsed >= 150); if (i >= 0) this.fire(rt, i, false); }
      }
    }
    if (F.step === 2) {
      if (F.doused < 3) F.fireDanger += dt;
      // 12/12 13:40 UTC クラウド 木津川口の一時間の持ち主（act bot 1300・1327：②の火消しの百秒、本人の討ち取り0〜2・「もっと強い奴と斬り合いたい」）：
      //   焙烙の煙に紛れて村上の小早が一艘、本人に一番近い乗り口へ斬り込む（①の抜け駆けと同じ控えの舟と兵・新しく増やさない）。
      //   段に入って二十秒から二秒おきに出し直し、出せなければ七十秒であきらめる。消火の手伝いは今の決まり（甲板で斬り合えば水夫が火へ回る）のまま。?k1212kzf=0 で前
      if (K1212KZF && !F.kzFireRaid && rt.t - F.stepT >= 20 && rt.t - F.stepT < 70 && rt.t >= (F.kzFireRaidT || 0)) {
        F.kzFireRaidT = rt.t + 2;
        if (this.launch(rt, 'w', KZ_HOU.raidDock(rt, -8), true, true)) {
          F.kzFireRaid = true;
          rt.say('物見', '煙の中から小早じゃ！　桶を置き、乗り口を守れ！', 3.5);
        }
      }
      if (rt.t >= (F.fireNoticeT || 0) && F.doused < 3) {
        F.fireNoticeT = rt.t + 1;
        rt.objProgress('main', `残る火は${3 - F.doused}か所。${F.fireDanger >= 60 ? '屋形に火が迫る。急げ' : F.water ? '水を掛けたら、桶へ戻れ' : '水桶を取り、火へ運べ'}`);
      }
      // 九鬼の水夫も手桶で火に掛かる（三十五秒・六十秒に一つずつ）。主人公一人に船の火を任せきりにしない
      // 10/31：三つ目は本人が一つでも消した時だけ水夫が消す（立っているだけで火の段が終わらない）
      // 11/4 jin：火の段の間に甲板で敵を討った者も同じ（bot act が乗り口で戦い続け、火で負けた）
      // 11/6 fix4：討てなくても、甲板へ上がった敵と間近で渡り合い続けた者も同じ（bot が乗り口で敵と組み合ったまま火で負けた）
      let fighting = false;
      for (const e of deckFoes(rt)) if (deckEnemy(e) && Math.hypot(e.pos.x - rt.player.u.pos.x, e.pos.z - rt.player.u.pos.z) < 3) { fighting = true; break; }
      // 12/26 15:50 UTC クラウド 木津川口の一時間の持ち主（K1226KZFR）：物見の「桶を置き、乗り口を守れ」で本人が乗り口に立ち、煙の中の小早の兵と船べり越しに
      //   突き合っても（舟の上の兵は甲板の敵に数えない）渡り合いに数えず、四十秒突き続けたまま屋形に火が回って負けた（act bot 1528）。船べりの三m 内の舟の敵も渡り合いに数える（?k1226kzfr=0 で前）
      if (K1226KZFR && !fighting && rt.player.u.alive) {
        const me = rt.player.u;
        for (const e of rt.army.units) if (e.team === 1 && e.alive && !e.gone && !e.dying && !e.fleeing && !e.isStruct && Math.hypot(e.pos.x - me.pos.x, e.pos.z - me.pos.z) < 3) { fighting = true; break; }
      }
      if (fighting) F.fireFight = (F.fireFight || 0) + dt;
      // 消火や迎撃を先に数える。最後の火も長く残れば水夫が駆けつけ、段が止まり続けない。
      const crewAt = [35, 55, 70][F.crewDoused || 0];
      const fireOwn = (F.playerDoused || 0) > 0 || (F.pk || 0) > F.firePk0 || (F.fireFight || 0) >= 10;
      const fireHelp = K1226KZFI ? fireOwn : F.doused < 2 || fireOwn || F.fireDanger >= 110;
      if (K1226KZFI && !fireOwn && F.doused < 3 && F.fireDanger >= 150) { this.lose(rt, '屋形に火が回った。船を離せ！', true); return; }
      if (F.doused < 3 && fireHelp && crewAt !== undefined && F.fireDanger >= crewAt) {
        const k = F.fl.findIndex((f) => f && !f.doused);
        F.crewDoused = (F.crewDoused || 0) + 1;
        if (k >= 0) {
          F.fl[k].doused = true; F.houroku[k].dousedAt = rt.t;
          rt.uninteract('f' + k); rt.unmark('f' + k); rt.world.removeFire(F.fl[k].f);
          F.doused++;
          rt.say('水夫', F.doused < 3 ? 'ここの火は消えた！　残る火も頼むぞ！' : 'よし、火はみな消えたぞ！', 3);
          if (F.doused >= 3) { this.board(rt); return; }
        }
      }
      if (F.doused >= 3) { this.board(rt); return; }
    }
    if (F.step === 3) {
      KZ_NORI.tick(rt, F.kzCtx || (F.kzCtx = this.kzCtx(rt)), elapsed);   // ③の中ほどの出来事（kizugawa/norikomi.js）
      // 迎撃と消火の間に退けた敵も守りの働きに数える。
      // 早く守り切って新手が尽きても、架空の四人を待たせない。
      // 討取りを味方に任せ、乗り口を守った者も拾う。屋根や屋形の裏の待機は数えない。
      // 救援の下知で乗り口を離れた者も、九鬼や屋形の前を守った時間を数える。
      // 壁の向こうや屋根の上で待つだけでは、救援先を守った事にしない。
      const rescuePost = F.kukiDanger ? F.roofDanger ? F.roofPost : F.kukiU.pos : null;
      let holding = rt.player.u.alive && Math.abs(rt.player.u.pos.y - DECK.y) < 0.5 &&
        (rescuePost && deckRouteDistance(rt.player.u, rescuePost) <= 4 &&
          !rt.army.wallBetween(rt.player.u.pos, 0, rescuePost) ||
          !F.roofDanger && deckRouteDistance(rt.player.u, F.guardPost) <= 4);
      // 案内が別の舟へ移っても、接舷中の乗り口を守る働きは失わない。
      if (!holding && !F.roofDanger && rt.player.u.alive && Math.abs(rt.player.u.pos.y - DECK.y) < 0.5) {
        for (const b of F.boats) if (b.alive && b.landed && b.exit && !b.withdrawing && !b.damageStage &&
            deckRouteDistance(rt.player.u, b.exit) <= 5 && !rt.army.wallBetween(rt.player.u.pos, 0, b.exit)) {
          holding = true; break;
        }
      }
      // 敵を迎えて持ち場の印から離れた時間も守備。新しい乗り口へ印が移っても実績を失わない。
      let fighting = false;
      if (!holding && !(F.boardHeld >= 60) && rt.player.u.alive && Math.abs(rt.player.u.pos.y - DECK.y) < 0.5) {
        for (const u of deckFoes(rt)) if (deckEnemy(u) && deckMeleeThreat(u) &&
            Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) < 3 &&
            !rt.army.wallBetween(rt.player.u.pos, 0, u.pos)) { fighting = true; break; }
      }
      if (holding || fighting) F.boardHeld = Math.min(60, (F.boardHeld || 0) + dt);
      // 指示書の九分以降に大将船へ。守備を果たした後、十分まで迎撃を引き延ばさない。
      const held = elapsed >= 130 && F.boardHeld >= 60 && !F.roofDanger && F.deckLost < 2;
      let contested = false;
      for (const u of deckFoes(rt)) if (deckEnemy(u)) { contested = true; break; }
      // 乗り口を守り続けた後は、離れた残兵や次々寄せる小早が残っていても大将船への下知を出す。
      const relieved = elapsed >= 210 && F.boardHeld >= 30 && !F.roofDanger && F.deckLost < 2;
      // 味方と迎撃して甲板の敵が尽きた場合も、四人目や持ち場の秒数を待ち続けない。
      const cleared = elapsed >= 210 && !contested && F.deckRepelled > F.boardRepelledStart;
      // 11/28 クラウド 木津川口の持ち主（K652「全部の戦を10分ぐらいに」・K673「16分で長め」）：大将船の段の刻限を九分→六分半（KZ_FLAGSHIP_AT）。
      // 12/13 00:40 UTC クラウド 木津川口の一時間の持ち主（台帳 12/12 21:57 の［未］・kaito 12/06「任務は本人がやらないと進まない」）：
      //   act bot 2151 の一本で③が本人の討ち取り0のまま、持ち場に立った秒（held/relieved）や味方の討ち（cleared）で済んでいた。
      //   ③で本人が一人も討っていない間は済ませない（七分＝四百二十秒たっても討てない時だけ前の条件で進め、詰まらせない）。
      //   代わりに二分を過ぎたら、甲板の敵を一人ずつ本人へ向かわせ、斬り合う相手を出す（敵の数・強さは同じ）。?k1213kz3=0 で前
      // 12/25 21:55 UTC クラウド 木津川口の一時間の持ち主（K1225KZT・K1497「達成しやすいと簡単すぎて離脱される」・act bot 2136「ちょっと簡単すぎるかも」）：
      //   ③「南と西の乗り口で毛利勢を討て」は本人の一討ちで〔済〕になっていた。乗り口を守る段なので本人の三討ちまで済ませない
      //   （五分たっても届かない時は前のとおり進めて詰まらせない・届くまで上の手で甲板の敵を本人へ向かわせる）。敵の数・強さ・描く数は同じ。?k1225kzt=0 で前
      const own3 = !K1226KZB3 || (F.pk || 0) - (F.pk3s || 0) >= 1 || F.boardHeld >= 45;
      if (!own3 && elapsed >= 330) { this.lose(rt, '乗り口を空け、毛利勢に甲板を取られた。乗り口へ戻れ！'); if (F.ending || rt.over) return; }   // 負けにできない時は前の締め（四百二十秒）
      const pk3 = !K1213KZ3 || (F.pk || 0) - (F.pk3s || 0) >= (K1225KZT ? 3 : 1) || (own3 ? elapsed >= (KZ1219PK3 ? 300 : 420) : elapsed >= 420);
      if (K1213KZ3 && !pk3 && elapsed >= 120 && rt.player.u.alive && !(rt.t < (F._kz3T || 0))) {
        F._kz3T = rt.t + 4;
        const me = rt.player.u;
        let best = null, bd = 1e9;
        for (const u of deckFoes(rt)) {
          if (!deckEnemy(u) || u.name || u.noTarget || u.invuln || u.type === 'gun' || u.type === 'bow') continue;
          if (u.target === me) { best = null; break; }
          const d0 = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
          if (d0 >= 30) continue;
          const d = KZ1219PK3 ? d0 + 20 * Math.max(0, Math.min(1, (u.hp ?? 1) / (u.maxHp || 1))) : d0;
          if (d < bd && !rt.army.wallBetween(me.pos, 0, u.pos)) { bd = d; best = u; }
        }
        if (best) { best.target = me; best.atk = null; best.aiT = Math.min(best.aiT || 0, 0.3); }
      }
      if (pk3 && elapsed >= 105 && rt.t >= KZ_FLAGSHIP_AT && !F.roofDanger && F.deckLost < 2 && (held || relieved || cleared || F.deckRepelled >= 4 && (F.deckRepelled - F.boardRepelledStart >= 4 || !contested))) {
        rt.award((t) => { if (!t.side.includes('甲板へ乗り込む敵を退けた')) t.side.push('甲板へ乗り込む敵を退けた'); }, '甲板の持ち場を守った');
        this.decisive(rt); return;
      }
      if (elapsed >= 130 && rt.t >= KZ_FLAGSHIP_AT && !F.roofDanger && F.deckLost < 2 && (F.pk || 0) >= 1 && pk3) { this.decisive(rt); return; }   // 屋形を守った後、戦い続けた者も決め手の段へ。
    }
    if (F.step === 4) {
      // 下知どおり大筒で横腹を待った者も、持ち場を守る働きとして援護する。
      // ①の到着を持ち越さず、この段で改めて西の大筒へ来た時だけ拾う。
      if (!F.flagshipAttended && rt.player.u.alive && Math.abs(rt.player.u.pos.y - DECK.y) < 0.5 &&
          deckRouteDistance(rt.player.u, F.guns[1].post) <= 2.6) F.flagshipAttended = true;
      // 援護も射界・玉込め・着弾を通す。時間だけで射程外の大将船を壊さない。
      // 12/26 19:00 UTC クラウド 木津川口の一時間の持ち主（K1226KZ4P・K1497「本人がやらないと進まない」）：act bot 1847 で④が六十一秒で〔済〕無しに消えた＝
      //   援護の筒の条件 F.pk が①〜③の討ちも数え、本人が西の大筒へ来ず④で一人も討たなくても六十秒で味方が大船を撃ち崩していた。④の討ちだけを数える（?k1226kz4p=0 で前）
      if (!F.bigSunk && elapsed >= 60 && (F.pf4 || (K1226KZ4P ? (F.pk || 0) > (F.pk4s ?? 0) : F.pk) || F.flagshipAttended)) {
        { const i = supportGun(rt, false, elapsed >= 150); if (i >= 0) this.fire(rt, i, false); }
      }
      // 11/19 クラウド持ち主：大船が射界の外で止まる・筒の前に敵が残る等で四分たっても崩れない時は、川口をふさぐ味方の大船が撃ち崩す（段で詰まらせない）。
      // 12/05 19:40 UTC クラウド 木津川口の持ち主（K652 一戦を十分ほど）：act bot 1922 の一本で本人が「九鬼嘉隆を守れ」の危急に二百四十秒張り付き、
      //   援護の筒も撃てず、この段が 248秒（一戦 842秒）に延びた（ほかの二本は 70〜75秒）→ 味方の大船が撃ち崩すのを四分→二分四十秒に（?kz4fb=240 で前）
      // K1226KZHO：④も、本人が西の大筒へ来ず、この段で一人も討たないままなら味方の大船は撃ち崩さない（三百秒で持ち場を空けた負け）
      const own4 = !K1226KZHO || F.flagshipAttended || (F.pk || 0) > (F.pk4s ?? 0);
      if (!F.bigSunk && !own4 && elapsed >= 300) { this.lose(rt, '大将船を撃たず、持ち場を空けた。持ち場を立て直せ！'); return; }
      if (!F.bigSunk && own4 && elapsed >= KZ_FLAG_FALLBACK && F.big && rt.player.u.alive && !F.ending && !rt.over) {
        rt.army.play('volley', { x: F.big.x + 20, z: F.big.z - 20 }, 1.4);
        this.breakFlagship(rt, false);
      }
      // 命中後の崩れを見せたら退きへ進む。砲撃が早く決まっても待たせない。
      // 再開時に命中時刻が残っていなくても、崩れた船を見届けてから退きへ進む。
      if (F.bigSunk && rt.t - (F.flagshipHitAt ?? F.stepT) >= 8) { this.retreat(rt); return; }
    }

  },

  boardFromBoat(rt, b, alive) {
    const F = rt.flags;
    // 大将船を狙う間も、既に寄せた小早の兵は乗り込む。
    // 乗り込みを止めるのは、一斉射で敵船が退き始めた時。
    // 12/19 23:05 UTC クラウド 木津川口の一時間の持ち主（act bot 2259 の POSLOG：海の逆寄せの小早が西の乗り口に着いても、甲板の上限六人が⑤の残りで埋まり〔da6〕
    //   乗員七人が一人も上がらず百秒舟に立ったまま＝逆寄せの討ち取り0で戦が 690〜740秒で締まっていた）：取って返した小早（kzGy の舟）は上限の数に縛らず上げる（?k1219kzp=0 で前）
    const gyaku = K1219KZP && b === F.kzGy?.boat && !F.kzGy.done;
    // 12/24 01:50 UTC クラウド 木津川口の一時間の持ち主（12/23 22:40 の未・kzy の後の act bot 2251・2257：逆寄せの間も兵糧船の段の他の小早（rear）が上がり、甲板に五〜六人溜まって討ち取り0）：
    //   逆寄せが続く間は、取って返した小早のほかの舟を乗り移らせない（舟は乗り口で順を待つ・人数は同じ）。?k1223kzy=0 で前
    if (K1223KZY && F.kzGy?.boat && !F.kzGy.done && b !== F.kzGy.boat) return 0;
    // 12/23 19:40 UTC クラウド 木津川口の一時間の持ち主（12/23 15:45 の未・act bot 1536-2 の写し：⑥の 650〜723秒に甲板の毛利方が十一〜十二人＝
    //   逆寄せの舟の七人が上限に縛られず、兵糧船の段の護衛の残り五人の上へ全員上がっていた）：逆寄せも上限に二人足した八人までにする
    //   （⑤の残りで六が埋まっても二人は上がる＝12/19 の「一人も上がらない」は起きない）。?k1223kzc=0 で前
    const cap = F.step === 1 ? 6 : F.step === 4 ? 4 : 6;
    // 12/23 23:20 UTC 同じ持ち主（kzy の後の act bot 2251：甲板を空けても逆寄せの八人が一度に上がり、本人は囲みの退き（避）のまま討ち取り0・命110→25 を三十秒）：
    //   逆寄せは甲板の上を三人までにして、残りは舟で順を待たせる（一度に斬り合う数を絞る・舟の人数は同じ）。?k1223kzy=0 で前
    if ((!gyaku || K1223KZC) && F.deckAttackers >= (gyaku && K1223KZY ? 3 : cap + (gyaku ? 2 : 0)) || rt.t < F.nextBoardAt && !(b.rear && F.step < 3) && !gyaku) return 0;   // 大船を引き付ける段は、新手の乗り込みを絞り、大筒へ戻る間を残す
    if (!b.rear && (F.step < 3 || F.step > 4 || F.bigSunk) || b.damageStage || b.withdrawing || !b.remaining || rt.t < b.nextBoard) return 0;
    // 退く組や倒れかけた兵を、新たな乗り込みへ戻さない。
    if (b.group?.routed) return 0;
    const u = b.group?.units.find(u => u.alive && !u.gone && !u.dying && !u.fleeing && !u.woundOut && u.shipBoat === b && !u.shipTransit.active);
    if (!u) { b.remaining = 0; return 0; }
    const tr = u.shipTransit;
    tr.active = true; tr.returning = false; tr.start = rt.t; tr.seenT = rt.t; tr.x = u.pos.x; tr.y = u.pos.y; tr.z = u.pos.z;
    tr.heading = u.heading; tr.stepped = false;
    b.remaining--; b.nextBoard = rt.t + (b.rear ? (F.step < 3 ? 0.7 : 2.5) : 6);   // ①の抜け駆けは一人ずつ討たれぬよう続けざまに渡る
    // 11/17 K358（写真の目・act bot「14分で5〜6人」）：乗り口を守る段（③）は討たれた乗り手の後を二秒で継がせ、甲板の斬り合いを途切れさせない（同時の数は六人のまま）。
    F.nextBoardAt = rt.t + (F.step === 3 ? 2 : 3); F.deckAttackers++;
    b.boarded = (b.boarded || 0) + 1;
    b.group.order = 'attack';
    return 0; // 兵は舟にいる時から本物なので人数を増やさない。

  },

  lose(rt, line, fireLost = false) {
    const F = rt.flags;
    // 消火の段は水夫の援護が終わるまで敗北にしない。大きな時間刻みでも火の処理より先に負けない。
    if (rt.flags.step === 2 && rt.flags.doused < 3 && !fireLost) return;   // K1226KZFI：誰も火に掛からず屋形に火が回った時だけ通す
    if (!rt.canFailMission()) return;
    if (rt.flags.ending || rt.over) return;
    rt.flags.ending = true; rt.tracker.main = false;
    rt.setPhase('end'); rt.objFail('main'); rt.objProgress('main', '');
    rt.unmark('big'); rt.unmark('guard'); rt.unmark('kuki');
    for (let i = 1; i <= 4; i++) rt.unmark('b' + i);
    for (let i = 0; i < 3; i++) { rt.unmark('g' + i); rt.unmark('f' + i); }
    rt.objProgress('main', line);
    rt.army.playFar('sig_nobiki', F.kukiU.pos, 0.9);
    rt.banner('持ち場を退く', line);
    rt.say('九鬼嘉隆', '皆の者、持ち場を退け！', 4);
    for (let i = 0; i < 3; i++) { rt.uninteract('g' + i); rt.uninteract('f' + i); }
    for (let i = 0; i < 4; i++) { rt.uninteract('water' + i); rt.unmark('water' + i); }
    // やり直しの札にも、今回起きた失敗条件を渡す。
    rt.finish({ failureReason: line, scriptedEnd: true }, 8);
  },

  onKill(rt, v, k) {
    const F = rt.flags;
    deckFall(rt, v);
    if (v.team === 1 && k && (k === rt.player.u || k.isPlayer)) F.pk = (F.pk || 0) + 1;
    if (v.team === 1) F.ek = (F.ek || 0) + 1; else F.ak = (F.ak || 0) + 1;
    if (v.team === 1 && v.group?.boat?.boarded && !v.shipBoat && !v.deckRepelled) { v.deckRepelled = true; F.deckRepelled++; }
  },
  onRout(rt, g) {
    const F = rt.flags;
    if (g.team === 1 && g.boat?.boarded) {
      for (const u of g.units) if (u.alive && !u.shipBoat && !u.deckRepelled) { u.deckRepelled = true; F.deckRepelled++; }
    }
    if (g.team !== 1 || !g.boat?.boarded || F.routSeen || F.ending) return;
    F.routSeen = true;
    rt.say('水夫', '敵が小舟へ逃げるぞ！　乗り口を固めてくれ！', 2.5);
  },
};

// 備え表と一致する推定兵数。局地の一人の損害を全軍の十人・二十人へ水増ししない。
kizugawa.force = (rt) => {
  const F = rt.flags;
  return { a: Math.max(0, 820 - (F.ak || 0)), a0: 820, b: Math.max(0, 4800 - (F.ek || 0) - (F.kzSunkMen || 0)), b0: 4800 };   // kzSunkMen＝大筒で沈んだ船の乗り手（?try=1 の時だけ数える）
};
// 命懸けの戦場（lethal.js）・この戦の怖さ（六百余艘に囲まれ、甲板に火と乗り込みが来る）
kizugawa.lethal = true;
// 12/12 15:40 クラウド 木津川口の持ち主（全アカウント最優先の重さ・大将船の段の引っかかり）：大将船（launchBig）の乗り手の頭（村上元吉・乃美宗勝）の
//   形を一コマで初めて作っていた＝一人 16〜18ms（PC 描かず・_f19 の EVAL で量った。二度目からは 0.5ms）。支度で温めて取り置く（army_reserve.js warmNamedLater の口 def.namedLater）。
//   姿の鍵は出る時（shipCrew の dress(list, MORI)）と同じ。姿・数・強さ・出る刻は同じ。?apx nof41busho で前
kizugawa.namedLater = ['村上元吉', '乃美宗勝'].map((name) => ({ type: 'samurai', team: 1, faction: 'mori', o: { ...MORI, name, horse: false, hat: 'kabuto_m', flagScale: 1.8 } }));
kizugawa.botDbg = (b) => (b.flags._kukiWhy ? 'K:' + b.flags._kukiWhy : '');
kizugawa.fearKind = { kind: '囲まれた船', note: '六百余艘に囲まれ、甲板に火と乗り込みが来る', w: { iso: 1.2 }, line: '船べりから上がって来るぞ！' };
kizugawa.sides = { a: { name: '織田水軍（九鬼）', mon: 'kuki' }, b: { name: '毛利水軍', mon: 'mori' } };
// 敵の大将船の主は史料で特定されない。名のある将を自船へ乗り込ませない。
// 軍議の図（K327）：九鬼の二手と滝川の白船、毛利の四手を、JIN の位置のまま駒で置く。敵の将の名は史料に無いので名は付けない
kizugawa.introFujin = [
  { team: 0, name: '九鬼嘉隆', x: 1, z: 4, men: 120 }, { team: 0, x: 38, z: -42, men: 120 }, { team: 0, x: 76, z: -84, men: 120 },
  { team: 0, x: -40, z: 56, men: 120 }, { team: 0, x: -2, z: 98, men: 120 }, { team: 0, x: 36, z: 140, men: 120 },
  { team: 0, name: '滝川一益', x: 84, z: 46, men: 100 },
  { team: 1, x: -130, z: 65, men: 1200 }, { team: 1, x: -226, z: 35, men: 1200 },
  { team: 1, x: -70, z: 149, men: 1200 }, { team: 1, x: -226, z: 149, men: 1200 },
];
kizugawa.famous = [];
kizugawa.date = () => '天正六年十一月六日　冬・辰から午';
kizugawa.canSkip = (rt) => (rt.phase === 'brief' && rt.t > 3 ? '戦いを始める' : '');
kizugawa.skip = (rt) => { if (rt.phase === 'brief' && !rt.flags.ending && !rt.over && rt.player.u.alive) kizugawa.cannons(rt); };
kizugawa.history = '『信長公記』巻十一によると、天正六年十一月六日、西国の船六百余艘が木津へ出た。九鬼嘉隆の船団は囲まれ、朝から昼まで海上で戦った。六艘の大船は敵を間近へ寄せ、大将の船と思われる船を大鉄砲で崩し、敵は近寄れなくなったと記す。鉄張りは『多聞院日記』に見えるが、覆った範囲には諸説がある。大船の大きさは『信長公記』別本の長さ十八間・幅六間（約三十三メートル・十一メートル）に拠った。『九鬼御伝記』では三艘ずつ二手に分かれ、敵船を二十四艘取ったともいう。毛利方の文書には木津への着岸が見え、この一戦で海の道が完全に断たれたかには異論もある。消火・乗り込み・荷駄船を一艘ずつ止める場面は、ゲームで補った物である。総兵数は味方八百二十（大船六艘と白船一艘）・敵四千八百の推定で、史料の数ではない。細かな配置と天候も推定である。勝ちは船団全体の封鎖ではなく、自分の船の持ち場を守り通す事とした。';
// 確認した史料の翻刻・現代語表記：
// https://kininaruart.com/artist/shincho/n11.html
// https://proto.harisen.jp/koramu/koramu-tekkousen2.htm
// 辰から午・木津浦への追い上げ：
// https://ja.wikisource.org/wiki/信長公記/我自刊我書
// 近い岸を低湿地・砂州とする地形の根拠（川筋の座標は推定）：
// https://www.oml.city.osaka.lg.jp/page/1146.html
// https://www.city.osaka.lg.jp/keizaisenryaku/cmsfiles/contents/0000626/626612/2syou.pdf


// 素直な遊び手：大筒を撃ち、火を消し、乗り込んだ毛利勢と戦う
// 船の持ち場と受けてからの反撃を、性格の突進で上書きしない。
kizugawa.botOrders = true;
// 12/23 15:25 クラウド 木津川口の一時間の持ち主（act bot --mobile 描かず 1517 の倒れ・1500〜1509 の写し：深手の退きで列の味方の後ろ四歩を取ると、
//   大筒の脇の味方の後ろ＝甲板の隅（−4,±12）・(4,−12) へ押し込まれ、乗り口から上がる舟の毛利勢に一m で囲まれて六十秒打たれ続け倒れた（④ 417秒・③ 297秒）。
//   甲板の上の退き先は、隅と乗り口の際を外した内側（x ±2.5・z ±8）に寄せる（遊び手の頭だけ・兵と傷は同じ）。?k1223kzb=0 で前
const K1223KZB = !/[?&]k1223kzb=0(&|$)/.test(globalThis.location?.search || '');
const kzBack = { x: 0, z: 0 };
// 12/28 13:00 UTC クラウド 木津川口の一時間の持ち主（act bot --mobile 描かず 1242 の★★「倒れて戦が終わった」④ 362〜401秒：退く本人が屋形の東 (4,11) で四十秒一歩も動けず
//   舟の毛利勢の弓・鉄砲で 58→0）：根＝ここの代入が上の定義の botRetreatWay（K1228KZRC の甲板の内への寄せ）を上書きしていて、K1228KZRC は一度も効いていなかった。
//   K1223KZB の寄せ先 (2.5,8) は屋形〔x ±2.475・z 5.5〜12.5〕の壁の際で、退き先が壁の中になり立ち尽くした。寄せた後に上の K1228KZRC を通す（兵・強さ・描く物は同じ）。?k1228kzrc=0 で前
const kzRcWay = kizugawa.botRetreatWay;
kizugawa.botRetreatWay = (b, back) => {
  const u = b.player.u;
  if (!K1223KZB || Math.abs(u.pos.y - DECK.y) > 0.8) return back;
  kzBack.x = Math.max(-2.5, Math.min(2.5, back.x)); kzBack.z = Math.max(-8, Math.min(8, back.z));
  return K1228KZRC && kzRcWay ? kzRcWay.call(kizugawa, b, kzBack) : kzBack;
};
// 12/28 16:05 UTC クラウド 木津川口の一時間の持ち主（act bot --mobile 描かず 1552 の★★「倒れて戦が終わった」③ 239〜251秒：命31→8 の本人が
//   大筒の脇 (-3,-9) で十二秒一歩も動かず、西の舟の毛利勢の鉄砲・弓 8〜38m に撃たれ続けて倒れた）：根＝共通の手当て（playbot survive）は
//   刃の敵が八歩より遠いと味方の脇で立ち止まって縛るが、被弾から六秒たたないと縛れず、舟の鉄砲は撃ち続けるので十二秒立ち尽くした。
//   舟の鉄砲・弓が狙う間の手当ては、屋形を間に挟んだ甲板の陰（屋形の東・西・南）へ歩いてから縛る（bot の頭だけ・兵・強さ・描く物は同じ）。?k1228kztp=0 で前
const K1228KZTP = !/[?&]k1228kztp=0(&|$)/.test(globalThis.location?.search || '');
const KZ_TP = [{ x: 3.8, z: 9 }, { x: -3.8, z: 9 }, { x: 0, z: 4.3 }];
const kzCabinBetween = (ax, az, bx, bz) => {
  for (let j = 1; j < 12; j++) {
    const x = ax + (bx - ax) * j / 12, z = az + (bz - az) * j / 12;
    if (x > CABIN.x0 && x < CABIN.x1 && z > CABIN.z0 && z < CABIN.z1) return true;
  }
  return false;
};
if (K1228KZTP) kizugawa.botTreatmentPoint = (b) => {
  const u = b.player.u;
  if (!u?.alive || Math.abs(u.pos.y - DECK.y) > 0.8) return null;
  let sx = 0, sz = 0, n = 0;
  for (const o of b.army.units) {
    if (o.team === u.team || !o.alive || o.gone || o.downed || o.fleeing || o.group?.routed || (o.type !== 'gun' && o.type !== 'bow')) continue;
    const dx = o.pos.x - u.pos.x, dz = o.pos.z - u.pos.z;
    if (dx * dx + dz * dz > 45 * 45) continue;
    sx += o.pos.x; sz += o.pos.z; n++;
  }
  if (!n) return null;
  sx /= n; sz /= n;
  let best = null, bd = Infinity;
  for (const w of KZ_TP) {
    if (!kzCabinBetween(sx, sz, w.x, w.z)) continue;
    const d = deckRouteDistance(u, w);
    if (d < bd) { bd = d; best = w; }
  }
  if (!best) return null;
  return deckWay(u, best);
};
kizugawa.botBrain = (b, inp, { goTo, patientStrike }) => {
  const p = b.player, u = p.u, F = b.flags;
  // K1228KZTP：手当ての点を持つ戦は一度縛ると次を縛らない（共通の峠の決め）。船の上では十五秒あけて次も縛れるようにする（共通の既定と同じ間）
  if (K1228KZTP && b.botTreatNext === Infinity) b.botTreatNext = b.t + 15;
  inp.quickCmd = null;
  inp.k.delete('KeyW'); inp.k.delete('KeyE');
  if (!u.alive || F.ending) return;
  // 深手の退避と手当ては共通の頭に任せる。手当ては体力の四分の三までなので、
  // 自然回復を待つと甲板の隅から二度と戦いへ戻れない。
  // 小舟で待つ兵へ向かうと、船べりへ押し続けて甲板の敵に背を向ける。
  // 守りの札と同じ、甲板へ上がり終えた敵だけを迎える。
  const nearby = nearestDeckThreat(b, u, 10);
  const guardEnemy = F.kukiDanger && F.step !== 2 ? F.roofDanger && F.roofEnemy?.alive ? F.roofEnemy : nearestDeckThreat(b, F.kukiU, kukiThreatRadius(F)) : null;
  const nearDistance = nearby ? Math.hypot(nearby.pos.x - u.pos.x, nearby.pos.z - u.pos.z) : Infinity;
  // 屋形が押されている時、離れた乗り口での追い掛けを続けない。
  // 槍の届く相手には構え、間が空いたら入口の守りへ戻る。
  const e = nearby && nearDistance < (F.roofDanger ? 2.4 : 3.5) ? nearby : guardEnemy || nearby;
  if (F.step === 0 && !nearby) { const g = KZ_OPEN.botGoal(b); if (g) { goDeckTo(b, inp, g.x, g.z, 1, goTo); return; } }
  const pre = F.step === 1 || kzSupplyGuns(F) || F.step === 4 && !F.bigSunk ? 'g' : F.step === 2 ? (F.water ? 'f' : 'water') : null;
  if (K0102KZW && F.step === 2 && pre && u.hp >= u.maxHp * 0.5 && !(e && Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) < 1.6)) {
    const ni = b.nearestInteract();
    if (ni && ni.hold && ni.id.startsWith(pre)) { inp.guardHold = false; inp.k.add('KeyE'); return; }
  }
  if (e && (!pre || guardEnemy || pre === 'g' && F.cannonGuard || Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) < 3.5)) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    // 大将側で見つけた敵は、遊び手からは屋形の裏にいる事がある。
    // 近さだけで壁へ槍を振らず、入口を回ってから迎える。
    if (b.army.wallBetween(u.pos, -1, e.pos)) {
      inp.guardHold = false;
      goDeckTo(b, inp, e.pos.x, e.pos.z, 0.8, goTo);
      return;
    }
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    const reach = p.weapon === 'sword' ? 1.6 : 2.4;
    if (d > reach) goDeckTo(b, inp, e.pos.x, e.pos.z, reach, goTo);
    // 構えたままの連打は払いになり、気力を失う。敵の隙に構えを解いて突く。
    patientStrike(p, inp, e, d);
    return;
  }
  inp.guardHold = false;
  // 救援の札と同じ持ち場へ向かう。退いた大将を入口で待ち続けない。
  if (F.kukiDanger && F.step !== 2) {
    const post = F.roofDanger ? F.roofPost : F.kukiU.pos;
    goDeckTo(b, inp, post.x, post.z, 0.8, goTo);
    return;
  }
  if (pre) {
    let it = null, bd = Infinity, bestScore = -Infinity;
    for (const x of b.interacts) if (x.id.startsWith(pre)) {
      if (pre === 'g') { const gi = +x.id.slice(1); if (b.t < F.guns[gi].cd || !cannonTarget(F, F.guns[gi])) continue; }
      const d = deckRouteDistance(u, x.pos);
      // 任務の印と同じく、横腹を撃てる筒を選び、屋形を回る道のりも数える。
      const score = (pre === 'g' ? cannonPriority(b, F.guns[+x.id.slice(1)]) : 0) - d * 0.1;
      if (score > bestScore) { bestScore = score; bd = d; it = x; }
    }
    // 11/29 クラウド 木津川口の持ち主（K582）：兵糧船の段で荷船がまだ届かない間、筒の選びが空のまま甲板の隅に立っていた。人と同じく印の大筒へ歩いて待つ
    if (!it && pre === 'g' && F.step === 6) {
      const post = KZ_HYORO.pin(b);
      if (post && Math.hypot(post.x - u.pos.x, post.z - u.pos.z) > 1.2) { goDeckTo(b, inp, post.x, post.z, 0.8, goTo); return; }
      const sp = F.kzHyoro?.ships?.find((s) => s.alive && !s.damageStage);
      if (sp) p.yaw = Math.atan2(sp.x - u.pos.x, sp.z - u.pos.z);
    }
    // 12/19 クラウド 木津川口の持ち主（act bot --mobile 描かず 2本続けて④で 479・507秒に倒れた）：④で撃てる筒が無い間、
    //   甲板の東の隅（4,±12）に立ち尽くして舟の鉄砲と乗り移る兵に囲まれた。人と同じく印の西の大筒の持ち場へ歩いて待つ（12/11 は待って達成）
    if (!it && pre === 'g' && F.step === 4 && !F.bigSunk) {
      const c = F.cannonPost || F.guns?.[1];
      if (c?.post && deckRouteDistance(u, c.post) > 1.2) { goDeckTo(b, inp, c.post.x, c.post.z, 0.8, goTo); return; }
      if (F.big) p.yaw = Math.atan2(F.big.x - u.pos.x, F.big.z - u.pos.z);
    }
    if (it) {
      if (bd > 1.2) goDeckTo(b, inp, it.pos.x, it.pos.z, 0.8, goTo);
      else {
        // 人が筒を据える時と同じく、狙う船の方を見てから放つ（撃った船が崩れるのを目で見る）
        const tg = pre === 'g' ? cannonTarget(F, F.guns[+it.id.slice(1)]) : null;
        if (tg) p.yaw = Math.atan2(tg.x - u.pos.x, tg.z - u.pos.z);
        inp.k.add('KeyE');
      }
    }
    return;
  }
  if (F.step === 3 || F.step === 4 && F.bigSunk || F.step === 5) {
    // 一斉射の後も甲板を守る。十歩より遠い残敵を見落として立ち止まらない。
    const q = nearestDeckThreat(b, u, 80);
    if (q) { goDeckTo(b, inp, q.pos.x, q.pos.z, 2, goTo); return; }
    // 敵が甲板へ上がるまで南だけで待つと、西の乗り口は鉄砲衆だけが戦う。
    // 次に接舷する小早の乗り口へ寄り、上がる敵を味方と迎える。
    // 舟は南西の曲がり口を通るので、残る二つの道の長さも数える。
    if (F.step === 3) {
      const next = nextBoardingBoat(b);
      if (next) {
        goDeckTo(b, inp, next.exit.x + (next.from === 's' ? 0 : 2), next.exit.z - (next.from === 's' ? 2 : 0), 1, goTo);
        return;
      }
    }
    goDeckTo(b, inp, 3.8, 10, 2, goTo);
    // 退きの段は、崩れた大将船と木津浦へ退く船団を見張る（物見の下知どおり）
    // 11/19 クラウド k365-cloud-03（中学生 bot 10回中5回 (2.92,7.89) で止まり）：着いた幅（2m）より広い 2.5m で向きを大将船（西）へ変えたので、
    //   2〜2.5m の間は前へ歩く押しのまま屋形の壁を向いて押し続けた。着いて足を止めてから向きを変える
    if (F.step === 5 && F.big && Math.hypot(u.pos.x - 3.8, u.pos.z - 10) <= 2) { inp.k.delete('KeyW'); p.yaw = Math.atan2(F.big.x - u.pos.x, F.big.z - u.pos.z); }
  }
};


const KZ1219MOB_ON = !/[?&]kz1219mob=0(&|$)/.test(globalThis.location?.search || '');
const KZ1219SP5_ON = !/[?&]kz1219sp5=0(&|$)/.test(globalThis.location?.search || '');
const KZ1219SP1_ON = !/[?&]kz1219sp1=0(&|$)/.test(globalThis.location?.search || '');
const KZ1219HOLD = !/[?&]k1219kzh=0(&|$)/.test(globalThis.location?.search || '');
const KZ1219HOLD4 = !/[?&]k1219kzh4=0(&|$)/.test(globalThis.location?.search || '');
const KZ1219BIG = (() => { try { return typeof location === 'undefined' || !/[?&]kz1219big=0/.test(location.search); } catch (e) { return true; } })();
const KZ_FLAG_FALLBACK = (() => { try { const m = typeof location !== 'undefined' && /[?&]kz4fb=(\d+)/.exec(location.search); return m ? +m[1] : 160; } catch (e) { return 160; } })();
export { kizugawa };
// K657②（11/25 わ）：毛利家編の木津川口（b_m07・b_m08）が同じ安宅船・鉄甲船の形をそのまま使う（K651 写さず import）。織田の戦の遊びは変えない
export { atakeLite as kzAtake, disposeShipCaches as kzShipCachesDispose };
// 12/14 同じ戦は同じ型（kaito「なんで織田編と毛利編の木津川が違うの」・docs/same_battle_templates_1214.md）：毛利家編 m08 も
//   この戦の湾をそのまま使う。海底と東の砂州・川口（height の甲板を除いた形）と、九鬼の大船六艘・滝川の白船の置き所（下の setup と同じ数）
export function kizuLand(x, z) {
  let h = -3 + 0.4 * Math.sin(x * 0.05) * Math.cos(z * 0.04);
  if (x > 180) {
    const bank = Math.min(1, Math.max(0, (Math.abs(z) - 24) / 46));
    const shore = Math.min(1, (x - 180) / 80);
    h = -3 + 6 * shore * shore * (3 - 2 * shore) * bank * bank * (3 - 2 * bank);
  }
  return h;
}
export const KZ_FLEET = { flagship: [0, 0, 0], escorts: [[38, -42], [76, -84], [-40, 56], [-2, 98], [36, 140]], rot: -Math.PI / 4, white: [84, 46] };

// K674（11/26 Sanae）：勝った後の史実の続きの段。oda_more2.js
import { odaMore2, MORE2 } from "./oda_more2.js";
import { allyGroupK } from './bhelp.js';
// 小早の乗り手が接舷できない時も、続きの二段の刻限を行軍の猶予で延ばし続けない。
MORE2.kizugawa.hardLimit = true;
odaMore2(kizugawa, 'kizugawa', (rt) => !rt.flags.ending && rt.player.u.alive);
// 11/29 03:45 UTC クラウド 第二次木津川口の持ち主（K582・本物らしさ）：続きの段（舷の斬り込み・焼き船）の寄せは、出所を甲板にしても、組の並べで
//   甲板の外の海の底（高さ -1.1・本人から四十〜五十m）に立ち、甲板へ来ないまま数秒で消えた（描かずの流し 552〜554秒）。
//   段の組の兵が甲板の外・海の底に立った最初の一コマに、一度だけ甲板の中央の筋（出所の周り・屋形の外）へ上げ、舷に鉤縄を掛ける（乗り込んだ形）
{
  const up0 = kizugawa.update;
  kizugawa.update = function (rt, dt) {
    const r = up0.call(this, rt, dt);
    const F = rt.flags;
    if (F.k652m !== 'on' || rt.over) return r;
    for (const g of F.dp?.cur?.groups || []) {
      if (g._kzDeck) continue;
      g._kzDeck = true;
      const P = rt.player?.u?.pos;
      const z0 = P && P.z >= 0 ? -8 : 2;   // 本人と反対の側（屋形 z 5.5〜12.5 を外す）
      let i = 0;
      for (const u of g.units) {
        if (!u.alive || u.gone || u.shipBoat || u.pos.y > 0) continue;
        const x = -3.6 + (i % 5) * 1.8, z = z0 - Math.floor(i / 5) * 1.3; i++;
        u.mesh?.position.set(x, DECK.y, z); u.pos.set(x, DECK.y, z);
      }
      if (i) { grapple(rt, DECK.x0 + 0.2, z0); grapple(rt, DECK.x1 - 0.2, z0 - 1.5); g.anchor = { x: 0, z: z0 }; }
    }
    return r;
  };
}
// 11/29 04:55 UTC クラウド 第二次木津川口の持ち主（K582 流れ・本物らしさ）：release_gate --mobile で「止まり3」（484・540・561秒・段6）。
//   描かずの流しで見ると、崩れた（flee）手負いの毛利の水夫が九鬼の大船の甲板から逃げ場が無く、屋形の脇 (4,5)〜(4,11) を行き来したまま残り、
//   本人がその横で二十六〜三十二秒止まった（兵糧船の段の始め）。→ 甲板の上で三秒逃げ場の無い崩れた敵は、近い舷から海へ飛び込む（水しぶき・組から外す）
{
  const up1 = kizugawa.update;
  kizugawa.update = function (rt, dt) {
    const r = up1.call(this, rt, dt);
    const F = rt.flags;
    if (rt.over || !(rt.t >= (F._kzJumpT || 0))) return r;
    F._kzJumpT = rt.t + 0.5;
    const me = rt.player?.u;
    for (const u of rt.army.units) {
      if (!u.alive || u.gone || u === me || !me || u.team === me.team || u.shipBoat || u.shipTransit?.active) continue;
      const P = u.pos;
      const onDeck = P.y > 1.5 && P.x > DECK.x0 && P.x < DECK.x1 && P.z > DECK.z0 && P.z < DECK.z1;
      const fleeing = u.group && (u.group.order === 'flee' || u.group.routed);
      if (!onDeck || !fleeing) { u._kzFlee = 0; continue; }
      u._kzFlee = (u._kzFlee || 0) + 0.5;
      if (u._kzFlee < 3) continue;
      const sx = P.x < 0 ? DECK.x0 - 0.8 : DECK.x1 + 0.8;
      // 12/11 JPjoy 8795（kaito_play_1211 の15「消える」）：描かずの通しで本人の五〜七m の甲板の真ん中から逃げる敵が煙と共に消えた→舷の際まで歩かせ、際で海へ飛ぶ（十五秒で際に着かない時だけその場）。?k1211kz=0 で前
      if (K1211KZ && Math.abs(P.x - sx) > 1.6 && u._kzFlee < 15) { u.moveTo = { x: P.x < 0 ? DECK.x0 + 0.3 : DECK.x1 - 0.3, z: P.z }; u.target = null; continue; }
      // 12/25 10:50 UTC クラウド 第二次木津川口の一時間の持ち主（全アカウントの一番の禁止・kaito 12/25「映っている兵が近づくと消えるのは一度でも一切禁止」）：
      //   舷の際に着いた・十五秒たった逃げる敵も、画面に映っている間（視錐台の内で視点の百五十m 内）は消さず、舷の際へ歩かせ続ける。画面の外に出た時だけ海へ（前の通り）。?k1225kzv=0 で前
      if (K1225KZV) {
        const cam = rt.camera?.position, v = F._kzSeeV || (F._kzSeeV = new THREE.Vector3());
        if (cam && rt.frustum && Math.hypot(P.x - cam.x, P.z - cam.z) < 150 && rt.frustum.containsPoint(v.set(P.x, P.y + 1, P.z))) {
          u.moveTo = { x: P.x < 0 ? DECK.x0 + 0.3 : DECK.x1 - 0.3, z: P.z }; u.target = null; continue;
        }
      }
      try { rt.army.smoke?.(sx, 0.4, P.z, 0, 0, 1.2); rt.army.despawn(u); } catch (e) { /* そのまま */ }
    }
    return r;
  };
}
// 12/12 持ち主 kizugawa（act bot 663秒 達成・本人の討ち取り8／味方131「斬り合う相手が少なくて退屈」・段2〜5 の本人の討ち 0〜1）：
//   甲板で本人の八歩内に中心のある味方の槍・刀の組は、刃を半分に（脇を固めて押さえ、止めは本人に譲る）。鉄砲・弓の組・敵の数と強さは同じ。
//   一秒に一度見直し、離れたら元の倍へ戻す。?k1212kz=0 で前
{
  const K1212KZ = !/[?&]k1212kz=0(&|$)/.test(globalThis.location?.search || '');
  const up2 = kizugawa.update;
  kizugawa.update = function (rt, dt) {
    const r = up2.call(this, rt, dt);
    const F = rt.flags, me = rt.player?.u;
    if (!K1212KZ || !me || !(rt.t >= (F._kzShareT || 0))) return r;
    F._kzShareT = rt.t + 1;
    const on = me.alive && !rt.over && !F.ending && (F.step || 0) >= 1 && Math.abs(me.pos.y - DECK.y) < 0.8;
    for (const g of rt.army.groups) {
      if (g.team !== me.team || !g.count) continue;
      let ranged = true, sx = 0, sz = 0, n = 0;
      for (const u of g.units) {
        if (!u.alive || u.isPlayer) continue;
        if (u.type !== 'gun' && u.type !== 'bow') ranged = false;
        sx += u.pos.x; sz += u.pos.z; n++;
      }
      // 12/12 13:50 UTC 一時間の持ち主（act bot 1338 の記録：①の抜け駆けの者を本人の二m 先で大筒の脇の鉄砲衆が討ち、①の本人の討ち取り 0・3・1・0）：
      //   ①②（大筒と火消し）の間は鉄砲の組も同じく本人の八歩内なら刃を半分に（止めは本人へ）。?k1212kzg=0 で前
      const near = on && n && (!ranged || K1212KZG && (F.step || 0) <= 2) && Math.hypot(sx / n - me.pos.x, sz / n - me.pos.z) < 8;
      if (near && g._kzShare == null) { g._kzShare = g.dmgMult ?? 1; g.dmgMult = g._kzShare * 0.5; }
      else if (!near && g._kzShare != null) { g.dmgMult = g._kzShare; g._kzShare = null; }
    }
    return r;
  };
}
// 12/12 15:55 UTC クラウド 木津川口の一時間の持ち主（act bot --mobile 1541 の一本：兵糧船の段 527〜535秒、甲板で舟の毛利勢の侍・足軽に一歩内で囲まれ八秒で命75→0）：
//   ⑤より後（退き・兵糧船・続きの段）で命三割半を切った時だけ、本人を狙う敵は近い一人を残し、ほかは近い味方と組ませる
//   （近くに味方がいなければ一息間を取る）。名のある将は外す。敵の数・強さ・本人の傷は同じ（徳川編の木津川口 ?k1212kz6 と同じ手）。?k1212kzm=0 で前
{
  const K1212KZM = !/[?&]k1212kzm=0(&|$)/.test(globalThis.location?.search || '');
  // 12/19 05:20 UTC クラウド 木津川口の持ち主（act bot --mobile 0514 の一本：③の末 331〜336秒、甲板で舟の毛利勢の侍に囲まれ〔崩囲〕五秒で倒れ、④に入って一秒で負け。
  //   12/19 03:37 の一本も④で倒れた）：同じ囲みのほどき（近い一人を残す）を③乗り口・④大将船の段からにする。敵の数・強さ・本人の傷は同じ。?kz1219mob=0 で前（⑤から）
  const KZ1219MOB = !/[?&]kz1219mob=0(&|$)/.test(globalThis.location?.search || '');
  const MOB_FROM = KZ1219MOB ? 3 : 5;
  const KZ1219BACK = !/[?&]k1219kzb=0(&|$)/.test(globalThis.location?.search || '');
  const KZ1219LAST = !/[?&]kz1219last=0(&|$)/.test(globalThis.location?.search || '');
  const KZ1219FAR = !/[?&]kz1219far=0(&|$)/.test(globalThis.location?.search || '');
  const up3 = kizugawa.update;
  kizugawa.update = function (rt, dt) {
    const r = up3.call(this, rt, dt);
    const F = rt.flags, me = rt.player?.u;
    if (!K1212KZM || !me || !me.alive || rt.over || F.ending || (F.step || 0) < MOB_FROM || me.hp >= me.maxHp * 0.35) return r;
    if ((F._kzMobT = (F._kzMobT || 0) - dt) > 0) return r;
    F._kzMobT = 0.5;
    const on = [];
    for (const o of rt.army.units) {
      if (!o.alive || o.team === me.team || o.target !== me || o.name || o.isStruct || o.fleeing || o.woundOut) continue;
      const d = Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z);
      if (d < 7) on.push([d, o]);
    }
    if (!on.length || on.length === 1 && !KZ1219LAST) return r;
    on.sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < on.length; i++) {
      const o = on[i][1];
      // 12/19 18:50 UTC クラウド 木津川口の持ち主（act bot 1839-3 の 731秒：⑤で外した足軽が本人の三・五m 内に六秒立った＝四m 退く先が舷や人で塞がる）：
      //   八m 内に味方がいなくても十八m 内の味方へ向かわせる（狭い甲板で立ち尽くさせない・?kz1219far=0 で前）
      let mate = null, md = KZ1219FAR ? 18 : 8;
      for (const a of rt.army.units) {
        if (!a.alive || a.team !== me.team || a === me || a.isStruct || a.fleeing || a.woundOut || a.civ) continue;
        const d = Math.hypot(a.pos.x - o.pos.x, a.pos.z - o.pos.z);
        if (d < md) { md = d; mate = a; }
      }
      // 12/19 14:10 UTC クラウド 木津川口の持ち主（act bot 1338-2 の 738秒：外した敵が本人の一歩脇に六秒以上ただ立った）→
      //   近くに味方がいない時は、本人から四m ほど間合いを取って構え直す（甲板の内に留める・?k1219kzb=0 で前）
      if (!mate) {
        o.target = null; o.atk = null; o.aiT = Math.max(o.aiT || 0, 1.2);
        if (KZ1219BACK) {
          const dx = o.pos.x - me.pos.x, dz = o.pos.z - me.pos.z, dl = Math.hypot(dx, dz) || 1;
          let bx = me.pos.x + dx / dl * 4.2, bz = me.pos.z + dz / dl * 4.2;
          if (Math.abs(o.pos.x) < 6 && Math.abs(o.pos.z) < 14) { bx = Math.max(-5, Math.min(5, bx)); bz = Math.max(-13, Math.min(13, bz)); }
          o.moveTo = { x: bx, z: bz };
        }
        continue;
      }
      o.target = mate; o.atk = null; o.aiT = Math.min(o.aiT || 0, 0.3);
      if (!(mate.atk && mate.target?.alive)) { mate.target = o; mate.aiT = Math.min(mate.aiT || 0, 0.3); }
    }
    // 12/19 18:40 UTC クラウド 木津川口の持ち主（act bot --mobile 1814 の一本：③末〜④ 389〜419秒、南西の乗り口の角 (-4,12) で命十五〜二十のまま
    //   残した一人の侍と三十秒斬り合い倒れ〔失〕）：命三割半を切った間は、残した一人も五m 内に味方がいればその味方と組ませる（味方が割って入る）。
    //   敵の数・強さ・本人の傷は同じ。?kz1219last=0 で前
    if (KZ1219LAST) {
      const o = on[0][1];
      let mate = null, md = 5;
      for (const a of rt.army.units) {
        if (!a.alive || a.team !== me.team || a === me || a.isStruct || a.fleeing || a.woundOut || a.civ) continue;
        const d = Math.hypot(a.pos.x - o.pos.x, a.pos.z - o.pos.z);
        if (d < md) { md = d; mate = a; }
      }
      if (mate) {
        o.target = mate; o.atk = null; o.aiT = Math.min(o.aiT || 0, 0.3);
        if (!(mate.atk && mate.target?.alive)) { mate.target = o; mate.aiT = Math.min(mate.aiT || 0, 0.3); }
      }
    }
    return r;
  };
}
// 12/19 17:05 UTC クラウド 木津川口の一時間の持ち主（act bot --mobile 1650 の一本：④大将船の段 445秒、命14 で南の乗り口の口に立つ間、
//   甲板へ上がった毛利の鉄砲に八m で撃たれ倒れ〔失〕＝舟の射手の一息 kz1219mob/sp5 は舟の上の者だけで、上がった鉄砲・弓は本人を撃ち続けた）：
//   命三割半を切った間は、五十五m 内で本人を狙う毛利の鉄砲・弓（名のある将は外す）を近い味方へ向け直す（味方がいなければ一息待たせる）。撃つ数・強さは同じ。?kz1219rg=0 で前
{
  const KZ1219RG = !/[?&]kz1219rg=0(&|$)/.test(globalThis.location?.search || '');
  const up4 = kizugawa.update;
  kizugawa.update = function (rt, dt) {
    const r = up4.call(this, rt, dt);
    const F = rt.flags, me = rt.player?.u;
    if (!KZ1219RG || !me || !me.alive || rt.over || F.ending || (F.step || 0) < 1 || me.hp >= me.maxHp * 0.35) return r;
    if ((F._kzRgT = (F._kzRgT || 0) - dt) > 0) return r;
    F._kzRgT = 0.5;
    for (const o of rt.army.units) {
      if (!o.alive || o.team === me.team || o.target !== me || o.name || o.isStruct || o.fleeing || o.woundOut || o.sidearm || (o.type !== 'gun' && o.type !== 'bow')) continue;
      const d = Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z);
      if (d > 55 || d < 2.5) continue;   // 脇差の間合いの者は囲みのほどきに任せる（舟の射手と同じ五十五m まで・1712 の一本は三十四m の鉄砲で倒れた）
      let mate = null, md = 30;
      for (const a of rt.army.units) {
        if (!a.alive || a.team !== me.team || a === me || a.isStruct || a.fleeing || a.woundOut || a.civ) continue;
        const e = Math.hypot(a.pos.x - o.pos.x, a.pos.z - o.pos.z);
        if (e < md) { md = e; mate = a; }
      }
      o.target = mate; o.atk = null; o.aiT = Math.max(o.aiT || 0, mate ? 0.8 : 1.5);
    }
    return r;
  };
}

// 12/26 22:50 UTC クラウド 木津川口の一時間の持ち主（act bot --mobile 2231：②火消しの段 197〜209秒、崩れて退く（fleeing）『舟の毛利勢』の足軽が
//   本人を狙いに持ったまま一・二〜一・七m で横から突き続け、命109→10 で倒れた〔足軽88〕＝崩れた者がまた戦っている）：
//   崩れて退く毛利勢（名のある将は外す）が本人を狙いに持っていたら、四分の一秒ごとに狙いと振りを外し退かせる。兵の数・湧き・強さ・出し入れは触らない。?k1226kzfl=0 で前
{
  const K1226KZFL = !/[?&]k1226kzfl=0(&|$)/.test(globalThis.location?.search || '');
  // 22:55 同じ回（act bot 2244：③ 254〜288秒に舟の上の鉄砲が十五〜二十m から二秒おきにも当て〔鉄砲244〕・命三割半の一息の後も当たった。
  //   見張りで撃ち手は舟の上（shipBoat・perch）で共通の頭の狙い target が本人のままだった＝上の舟の射手の作り（四秒に一発・三割半の一息）を素通り）：
  //   舟の上の鉄砲・弓が共通の頭で本人を狙いに持っていたら同じく外す（本人を狙うのは舟の射手の作りの四秒に一発だけ）。?k1226kzsb=0 で前
  const K1226KZSB = !/[?&]k1226kzsb=0(&|$)/.test(globalThis.location?.search || '');
  const K1227KZSP = !/[?&]k1227kzsp=0(&|$)/.test(globalThis.location?.search || '');
  const up5 = kizugawa.update;
  kizugawa.update = function (rt, dt) {
    const r = up5.call(this, rt, dt);
    const F = rt.flags, me = rt.player?.u;
    // 12/27 09:40 UTC クラウド 木津川口の一時間の持ち主（act bot --mobile 描かず 0921：③ 268〜283 秒、命 18→8 で退く本人に舟の毛利勢の弓が八m から五秒おきに四本〔弓6×4〕立ち倒れた★★。
    //   舟の射手の作りの「命三割半を切ったら本人を選ばない一息」は狙いだけを外し、味方を狙った矢・弾が通り道の本人に立つ流れ矢と、甲板へ上がった射手の共通の頭の一撃が素通りしていた）：
    //   命三割半を切った間に舟の毛利勢（名の無い鉄砲・弓）の矢・弾が本人に当たったら、かすり（三割）にする。刃の傷・撃つ数・狙い・強さ・三割半より上の当たりは同じ。?k1227kzsp=0 で前
    if (K1227KZSP && rt.army && !rt.army._kzSpareDmg) {
      const army = rt.army, dmg0 = army.damage;
      army._kzSpareDmg = true;
      army.damage = function (t, amount, src, opts) {
        if (t?.isPlayer && amount > 0 && src && !src.name && src.team !== t.team && (src.type === 'gun' || src.type === 'bow') &&
          src.group?.name === '舟の毛利勢' && t.hp < t.maxHp * 0.35 && (rt.flags?.step || 0) >= 1) amount *= 0.3;
        return dmg0.call(this, t, amount, src, opts);
      };
    }
    if (!K1226KZFL || !me || !me.alive || rt.over) return r;
    if ((F._kzFlT = (F._kzFlT || 0) - dt) > 0) return r;
    F._kzFlT = 0.25;
    for (const o of rt.army.units) {
      if (!o.alive || o.target !== me || o.team === me.team || o.name || o.isStruct) continue;
      if (!o.fleeing && !(K1226KZSB && o.shipBoat && (o.type === 'gun' || o.type === 'bow'))) continue;
      o.target = null; o.atk = null; o.aiT = Math.max(o.aiT || 0, 1);
    }
    return r;
  };
}

// 12/12 20:30 UTC クラウド 木津川口の一時間の持ち主（物差し 12/12 問い1「任務は一戦に3〜6つ・同じ任務が二度出ない」）：
//   friend_rules_probe（描かず act bot 720秒）で右上の主の札が十四（舳先・大筒へ戻れ・法螺貝・水桶・陣太鼓・横腹・甲板に残る×2・退き太鼓・兵糧船・水夫・決死の組・見送り）・
//   「甲板に残る敵を退けよ」が二度出ていた → 共通の部品 k1212_mono.js で、右上の段の一行（KZ_STAGE_TEXT・①〜⑤）と同じ五つ＋見送りの六つにまとめる。
//   段の判定・ピン・敵の数と動きは変えず、札の字と id だけ（英語は i18n_kizugawa.js・en_oda.js に同じ字がある）。⑤は中の段ごとに〔済〕→出直すので見送りへ替わる時に済にする。?k1212mono=0 で前
kizugawa.missionGroups = [
  // 12/25 10:40 UTC クラウド 第二次木津川口の一時間の持ち主（K1497「チェックマークが頻繁に現れると簡単すぎる」・act bot --mobile 1023：①の間、右上に
  //   「西の大筒で迫る小早を撃て」と「鉄砲衆を率い、西の大筒で敵船を撃て」の二行が並び、①が済むと〔済〕が二つ出た）：①の大筒の札（kaimaku.js の「西の大筒へ戻り」・
  //   段の初めの「西の大筒で敵船を撃て」）も①の一行にまとめる。?k1225kzx=0 で前
  [K1225KZX ? /舳先|大筒へ戻れ|西の大筒へ。|西の大筒で鉄砲衆を率いよ|敵船を迎えよ|法螺貝の合図|西の大筒へ戻り|西の大筒で敵船を撃て/ : /舳先|大筒へ戻れ|西の大筒へ。|西の大筒で鉄砲衆を率いよ|敵船を迎えよ|法螺貝の合図/, KZ_STAGE_TEXT[0]],
  [/水桶|火を消せ/, KZ_STAGE_TEXT[1]],
  [/陣太鼓|乗り口/, KZ_STAGE_TEXT[2]],
  [/横腹|大将船/, KZ_STAGE_TEXT[3]],
  [/甲板に残る|退き太鼓|甲板を守り|兵糧船|水夫|決死の組/, KZ_STAGE_TEXT[4]],
  // 12/24 07:40 UTC クラウド 木津川口の一時間の持ち主（act bot --mobile 描かず 0715：達成なのに右上の⑤「甲板を守り、西の大筒で兵糧船を止めよ」が終わりまで〔済〕にならず、
  //   見送りの札が「甲板で、退く毛利の船団を見張れ」（kizugawa/yoin.js）に変わっていて六つ目に合わず、⑤を閉じる口が無かった）：見張れの札も六つ目にまとめる。?k1224kzm=0 で前
  [/[?&]k1224kzm=0(&|$)/.test(globalThis.location?.search || '') ? /見送れ/ : /見送れ|退く毛利の船団を見張れ/, '退く毛利の船団を見送れ'],
];
kizugawa.monoKeepOpen = ['mono4'];

// 12/29 13:40 UTC kaito2 毎時（K835・kaito_play_1211 の19「札が数秒ごとに替わる」の残り）：今の main の描かずの通し（journey_trace と同じ bot・587秒）で、
//   右上の主の札は 6 回だけだが、その下の補足の行が 143 回（①の 90〜96秒に「敵を退け、西の大筒へ戻れ」⇔「敵船が近いぞ」が一〜四秒ごと・③は 105 秒に 46 回）替わっていた。
//   根＝寄る・守る・数えの補足を呼ぶ所が十八あり、それぞれが今の状態をそのまま字にする。呼ぶ側は触らず、この戦の補足の口（rt.objProgress）一か所で、
//   別の文への替わりは今の文を八秒見せてからにする（同じ文の数だけの替わり・空に戻す・危急〔危ない〕・段が替わった時はすぐ通す）。段・ピン・兵は触らない。?k1229kzh=0 で前
{
  const K1229KZH = !/[?&]k1229kzh=0(&|$)/.test(globalThis.location?.search || '');
  const up6 = kizugawa.update;
  kizugawa.update = function (rt, dt) {
    if (K1229KZH && !rt._kzPH && typeof rt.objProgress === 'function') {
      const st = rt._kzPH = { shape: '', t: -99, cur: null, id: null };
      const op = rt.objProgress.bind(rt);
      rt.objProgress = (id, s) => {
        if (typeof s !== 'string' || !s) { st.shape = ''; return op(id, s); }
        const shape = s.replace(/\d+/g, '#'), now = rt.t || 0;
        if (shape !== st.shape && st.shape && id === st.id && rt._monoCur === st.cur && now - st.t < 8 && !/危ない/.test(s)) return;
        if (shape !== st.shape || id !== st.id || rt._monoCur !== st.cur) { st.shape = shape; st.t = now; st.cur = rt._monoCur; st.id = id; }
        return op(id, s);
      };
    }
    return up6.call(this, rt, dt);
  };
}

// 12/20 02:00 UTC クラウド 木津川口の一時間の持ち主（act bot --mobile 描かず 0150 の一本：687秒 達成・討ち取り9「斬り合う相手が少なくて退屈」。
//   段の討ち ①5 ②0（火消し） ③0 ④0 ⑤1＋3＝③で本人の討ちが一人になった後と、⑤の退き〜兵糧船〜逆寄せの二百秒、甲板の敵は味方とだけ斬り合っていた）：
//   ③（本人が一人討った後）と⑤の間、本人の命が三割半より上で、本人に向かう甲板の敵が一人もいなければ、四秒に一人、三十m 内の甲板の敵（手負いを先に・
//   鉄砲弓と名のある将は外す・逃げる者は外す）を本人へ向ける（③の本人の一人目まで〔K1213KZ3〕と同じ手）。敵の数・強さ・本人の傷は同じ。?k1220kzd=0 で前
{
  const K1220KZD = !/[?&]k1220kzd=0(&|$)/.test(globalThis.location?.search || '');
  const up5 = kizugawa.update;
  kizugawa.update = function (rt, dt) {
    const r = up5.call(this, rt, dt);
    const F = rt.flags, me = rt.player?.u;
    if (!K1220KZD || !me || !me.alive || rt.over || F.ending || F.kzYoin || !(rt.t >= (F._kzDT || 0))) return r;
    const st = F.step || 0;
    if (!(st === 3 && (F.pk || 0) - (F.pk3s || 0) >= 1 || st >= 5)) return r;
    F._kzDT = rt.t + 1;
    if (me.hp < me.maxHp * 0.35 || Math.abs(me.pos.y - DECK.y) > 0.8) return r;
    let best = null, bd = 1e9;
    for (const u of deckFoes(rt)) {
      if (!deckEnemy(u)) continue;
      if (u.target === me && (u.type !== 'gun' && u.type !== 'bow')) return r;   // もう一人向かっている
      if (u.name || u.noTarget || u.invuln || u.type === 'gun' || u.type === 'bow') continue;
      const d0 = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
      if (d0 >= 30) continue;
      const d = d0 + 20 * Math.max(0, Math.min(1, (u.hp ?? 1) / (u.maxHp || 1)));
      if (d < bd && !rt.army.wallBetween(me.pos, 0, u.pos)) { bd = d; best = u; }
    }
    if (best) { best.target = me; best.atk = null; best.aiT = Math.min(best.aiT || 0, 0.3); F._kzDT = rt.t + 4; F._kzDN = (F._kzDN || 0) + 1; }
    return r;
  };
}
