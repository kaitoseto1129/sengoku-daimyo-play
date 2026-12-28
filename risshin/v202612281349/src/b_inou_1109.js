// ======================================================================
// 稲生の戦い　「一番最初の戦」（kaito 11/9 夜・docs/ino_spec_1109.md）
//   主人公は名を呼ばれない足軽。命令の権限は無く、隊長について行き、出ろと言われたら出て、退けと言われたら退く。
//   流れ：行軍（遠くの信長）→ 物見との初めての斬り合い →「追うな！」→ 前衛に合流（林勢・奥に柴田の旗）→ 林勢と押し合い
//   → 新六の手負い（助けるかは選べる）→ 隊長の討死 → 佐久間隊へ合流 → 林の大旗が倒れる → 柴田勢の前進（遠くの柴田）
//   → 戦線が下がる → 柴田が山田治部左衛門を討つ → 名塚砦へ退く → 信長が来て軍が向き直る → 押し返す → 柴田は手負うて整然と退く
//   → 追撃停止 → 戦の跡を歩く → 退く柴田を黙って見る → 結果は「足軽」のまま。
//   地面・田・稲架・名塚の砦は b_inou_spec.js の物を使う。座標：南が +z（出だし）、北が −z（敵）。
// ======================================================================
import * as THREE from 'three';
import { K1216OS } from './k1216_shapes.js';
import { inou_spec as BASE, reeds, hasaField, farmHouses, paddyRice, nazukaFort, strayArrows } from './b_inou_spec.js';
import { enemyGroup, allyGroup } from './bhelp.js';
import { placeGroup } from './b_opening.js';
import { nobori, dorui, palisade, yagura, makeSimpleBatch, finalizeSimpleBatch } from './props.js';
import { MEM_TIGHT } from './settings.js';
import { sfx, playMusic, stopMusic, stillMoment } from './audio.js';
import { inouEnemyAlive, INO_GOALS } from './b_inou_goals.js';
import { sightScreenUnit, sightPoint } from './battle_sight.js';
import { VIEW } from './viewport.js';
import { depthReserve } from './depth_reserve.js';
import { isTouch as TOUCH } from './touch.js';
import { tedoMemCap } from './tedorigawa/yasumi.js';   // K659 携帯の本物の兵の間引き（共通・上限を越える時だけ）
import { isEn, addEn } from './i18n.js';
import { tickZenmon } from './inou/zenmon.js';   // 12/10 クラウドす：押し返しで居合わせた時だけ禅門が神戸平四郎を斬り、造酒丞が首を取らず先へ（公記・?k_zenmon=0 で前）
import { tickOhara } from './inou/ohara.js';   // 12/10 クラウドわ：向き直りで旗本が着いた時、造酒丞と森が土田の大原を突き伏せ首を取ろうとする所へ柴田勢が押し返し→大音声（公記・?k_ohara=0 で前）
import { applyK1212 } from './inou/k1212.js';   // 12/12 友達の遊びの声（docs/specs/inou_friend_1212.md）：教え＋任務五つ。?k1212=0 で前
import { tickHashimoto } from './inou/hashimoto.js';   // 12/10 クラウドわ：押し返しで名塚の砦から佐久間大学が打って出て、橋本十蔵と組み打ちで討つ（公記・甫庵・?k_hashimoto=0 で前）
// K516 英語版：英語の時だけ稲生の字の表を読む（日本語の時は読まない・重さ0）
if (isEn()) import('./i18n_inou.js').then((m) => addEn(m.default)).catch(() => {});

const K835Z = typeof location === 'undefined' || !/[?&]k835z=0(&|$)/.test(location.search);
const inField = new WeakSet();   // K835：一度枠へ入った本人
const XW = 74, ZS = 146, ZN = -146;
const START = { x: 12, z: 136 };
// 12/11 kaito 34「砦は作ってきたしっかりした砦を使う」：名塚の砦を見えない壁の内（西の奥 58,124）に、土塁と丸太の柵・井楼・幟の作りで置き、
//   退く先・集まる所はその門の前にする（前は壁の外 96,116 の杭だけの囲いで、退く先 46,122 は砦の無い野だった）。?k1211_34=0 で前
const K34 = !/[?&]k1211_34=0/.test(globalThis.location?.search || '');
export const NAZUKA_FORT = K34 ? { x: 58, z: 124, r: 10 } : { x: 96, z: 116, r: 11 };
const NAZUKA_PT = K34 ? { x: 47, z: 113 } : { x: 46, z: 122 };     // 退く先：名塚砦の門の前
const NK = MEM_TIGHT ? 0.8 : 1;
const N = (n) => Math.max(2, Math.round(n * NK));
const unitLive = (u) => u.alive && !u.gone;
const live = (g) => g && g.units.some(unitLive);
// 12/01 K738：毎コマの判定用（配列も関数も作らない）
const NONE = Object.freeze([]), NORTH = Object.freeze({ x: 0, z: -1 });
const inouGone = (g) => g.routing || g.order === 'retreat' || g.inouRetiring, inouKeep = (g) => !inouGone(g);
const aliveIn1 = (g) => { let n = 0; for (const u of g.units) if (u.alive && !u.gone) n++; return n; };
const aliveIn = (list) => { let n = 0; for (const g of list || NONE) if (g) n += aliveIn1(g); return n; };
// 退場は描画の片付け。命を残して去った兵も全軍の生存者に含める（討死は命が零）。
// 12/11 クラウドし（kaito_play_1211 の5「始まる前から両軍の数が減り、棒が半分ほどで始まる」）：遠くで待つ柴田勢は開戦前に real_focus.js が眠らせ（g._rfBank・討たれていない）、
//   組から抜けた分を討死に数えて敵が 1,700→1,010・棒が六割で始まっていた→眠らせた数も生きている数に足す（眠らせて組に残る抜け殻は二度数えない・?k1211_5=0 で前）
const K1211_5 = typeof location === 'undefined' || !/[?&]k1211_5=0/.test(location.search);
const banked = (g) => (K1211_5 && g?._rfBank?.n) || 0;
const survivorsIn = (list) => {
  let n = 0;
  for (const g of list || NONE) if (g) {
    const bank = banked(g); n += bank;
    for (const u of g.units) if (u.alive || u.gone && u.hp > 0 && !(u._shrunk && bank)) n++;
  }
  return n;
};
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const ZAKO = { armor: 0x2e2822, hatColor: 0x1c1916, lace: 0x6a4a30, cloth: 0x7a5236 };
const HAYA = (list) => list.map((s) => ({ ...s, o: { ...ZAKO, flag: 'nobukatsu', ...(s.o || {}) } }));
const SHIBA = (list) => list.map((s) => ({ ...s, o: { ...ZAKO, flag: 'kari', flagShape: 1, ...(s.o || {}) } }));
// 柴田勢は林勢より整う：揃いの黒い具足・旗が多い
const SHIBA_SET = (list) => list.map((s) => ({ ...s, o: { armor: 0x1d1b19, hatColor: 0x161412, lace: 0x3a3430, flag: 'kari', flagShape: 1, flagScale: 1, ...(s.o || {}) } }));
const FORCE = { a: 700, a0: 700, b: 1700, b0: 1700 };
const round10 = (n) => Math.max(0, Math.round(n / 10) * 10);
const COMRADES = ['弥助', '源太', '新六'];
// 討たれない印だけでは、共通の手傷処理が主人公の討ち取りへ替える。
// この二将の最期と退却は、この戦の下知で動かす。
const scriptedWound = () => {};
// この戦の台詞だけを通す（共通の褒め言葉・「でかした」などを出さない。初めて討っても祝わない）
function say(rt, who, text, d) {
  const F = rt.flags;
  // 予約した時には生きていても、発声する前に討たれたり戦場を去る事がある。
  if (COMRADES.includes(who) || who === '隊長') {
    const u = who === '隊長' ? F.capU : who === '新六' ? F.shinrokuU : F.mates?.units.find((v) => v.name === who);
    if (!u?.alive || u.hp <= 0 || u.gone || u.dying || u.downed) return;
  }
  F._mine = true;
  try { rt.say(who, text, d); } finally { F._mine = false; }
}

// 名塚の砦：土塁と丸太の柵の囲い（b_inou.js の砦と同じ作り）、門は北東（退いて来る味方の側）、井楼一つと織田の幟
function nazukaFortSolid(rt) {
  const W = rt.world, q = NAZUKA_FORT, batch = makeSimpleBatch(), n = 16;
  const gate = Math.atan2(NAZUKA_PT.x - q.x, NAZUKA_PT.z - q.z);
  for (let i = 0; i < n; i++) {
    const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, am = (a0 + a1) / 2;
    let da = Math.abs(am - gate) % (Math.PI * 2); if (da > Math.PI) da = Math.PI * 2 - da;
    if (da < 0.45) continue;   // 門の口
    const seg = [q.x + Math.sin(a0) * q.r, q.z + Math.cos(a0) * q.r, q.x + Math.sin(a1) * q.r, q.z + Math.cos(a1) * q.r];
    dorui(W, seg, -Math.sin(am), -Math.cos(am), { h: .8, w: 2, capEnds: true, closeBack: true, batch });
    palisade(W, seg, { h: 2.6, batch });
  }
  finalizeSimpleBatch(rt, batch);
  rt.scene.add(yagura(W, q.x + 3, q.z + 2, { logFrame: true, kind: 'ro', height: 8, boarded: true }));
  const gx = Math.sin(gate), gz = Math.cos(gate);
  for (const s of [-1, 1]) rt.scene.add(nobori(W, q.x + gx * (q.r + 1.5) + gz * s * 4, q.z + gz * (q.r + 1.5) - gx * s * 4, 'oda', 6));
  rt.scene.add(nobori(W, q.x - 4, q.z - 3, 'oda', 6));
}

const REGROUP_TARGET = { pos: NAZUKA_PT, label: '名塚砦' };
function regroupTarget(F, L) { return L ? { pos: L.pos, label: L === F.sakumaU ? '佐久間隊' : '隊長', unit: L } : REGROUP_TARGET; }

// 林勢の姿を隠した親や、場面から外した兵に印だけを残さない。
const enemySignSizes = new WeakMap();
function inoEnemySignVisible(rt, u) {
  if (!u?.alive || u.hp <= 0 || u.gone || u.dying || u.downed || u.camHidden || !u.mesh) return false;
  let inScene = false;
  for (let o = u.mesh; o; o = o.parent) {
    if (o.visible === false) return false;
    if (o === rt.scene) { inScene = true; break; }
  }
  // 遠い兵が数画素でも、見通しだけでは大きな▼が横一列に残る。
  // 体を見分けられる大きさで印へ渡す。境目では幅を持たせ、点滅を防ぐ。
  const e = rt.camera.matrixWorldInverse.elements, p = u.pos;
  const depth = -(e[2] * p.x + e[6] * (p.y + .9) + e[10] * p.z + e[14]);
  const height = (u.mounted ? 2.6 : u.bodyHeight || 1.72) * VIEW.h * rt.camera.projectionMatrix.elements[5] / (2 * Math.max(.01, depth));
  const visible = inScene && depth > 0 && height >= (enemySignSizes.get(u) ? 12 : 16) &&
    sightScreenUnit(rt, u) && sightPoint(rt, u.pos, 170, true, u.mounted ? 1.6 : .8);
  enemySignSizes.set(u, visible);
  return visible;
}

// 行き先のピン：始めから終わりまで切らさない（関所 3）。遠くは金の▼に距離、近くは地面のピン
const K1211_11 = typeof location === 'undefined' || !/[?&]k1211_11=0(&|$)/.test(location.search);
function pinTo(rt, pos, label, unit = null) {
  const F = rt.flags;
  F.beginnerPinTarget = null;
  if (!pos) { F.farPin = null; return null; }
  const P = rt.player.u.pos;
  if (near(pos, P) > 30) {
    const far = F.farPinObj || (F.farPinObj = { x: 0, z: 0, r: 0, label: '' });
    // 12/11 kaito 実機 11「狙う敵に名（稲生原）を出すのをやめる」：敵へ導く遠い▼には場所の名を添えない（?k1211_11=0 で前）
    const foeFar = K1211_11 && !!unit && unit.team !== rt.player.u.team;
    far.x = pos.x; far.z = pos.z; far.r = 28; far.label = foeFar ? '' : label;
    // 遠くでは場所名と距離を出し、三十m 内で人物本人の印へ渡す。
    far.unit = null; far.enemy = false;
    F.farPin = far;
    return null;
  }
  F.farPin = null;
  const pin = F.beginnerPin || (F.beginnerPin = { x: 0, z: 0, r: 0 });
  pin.x = pos.x; pin.z = pos.z; pin.r = 3; pin.label = label;
  // 名塚への到着後も、向き直る下知までは同じ場所を示す。
  pin.hideDistance = 0; pin.hide = 0; pin.always = true;
  // 隊長のそばに並んでも案内を消さず、移動する本人の頭上を追う。
  pin.unit = unit; pin.enemy = !!unit && unit.team !== rt.player.u.team; pin.flagDestination = !unit;
  F.beginnerPinTarget = pin;
  return pin;
}

// 前の流れと 12/12 の流れ（inou/k1212.js）で同じ支度：本人の傷の床・初陣の札・田と稲架と家・名塚の砦・曇りの霧
function inouCommon(rt) {
  const W = rt.world;
  { const P = rt.player, td = P.takeDamage, k = rt.def.cutFloor; P.takeDamage = function (a, s) { const m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow'; const d = td.call(this, a, s); return s && !s.isStruct && !m && d > 0 ? d * k : d; }; }
  if (K1216OS) rt._fbIntro = true; else { let fb = rt.firstBattle; Object.defineProperty(rt, 'firstBattle', { configurable: true, get() { return fb && !window.__game?.hud?.introWaiting; }, set(v) { fb = v; } }); }   // 12/16 クラウドせ：k1216_shapes.js
  rt.def.playerAtkMax = rt.world.def.playerAtkMax = 2;
  reeds(rt); hasaField(rt); farmHouses(rt); paddyRice(rt); if (K34) nazukaFortSolid(rt); else nazukaFort(rt);
  { const lookOf = W.lookOf, upd = W.update;
    W.lookOf = function (key) { const L = lookOf.call(this, key); if (key === 'day') { L.fog.setHex(0x8c9a8e); L.sunI *= 0.78; L.hemiI *= 1.18; L.cover = Math.max(L.cover, 0.62); } return L; };
    if (W.timeKey === 'day') W.applyLook(W.lookOf('day'));
    W.update = function (dt, focus) { const r = upd.call(this, dt, focus), fog = this.scene.fog, f = Math.floor(fog.far);
      if (this.timeKey === 'day' && f >= 85 && f < 210) fog.far = 210 + (fog.far - f); return r; }; }
}

// 11/15 K338（遊ぶ長さ 約10分→4〜7分・CLAUDE.md 2章）：作り直さず段の待ち（前衛58/100→40/70・隊長の討死90→48・林の崩れ36→22・柴田の出16・山田38・退く72・名塚の着き14→22m・押し返し36・追撃停止16・締め20）を縮めた
const ino = {
  ...BASE,
  reserveBox: { xw: XW - 20, zn: ZN + 16, zs: ZS - 16 },   // 待つ備（depth_reserve.js）を戦う者の範囲の内に置く（外に出すと引き戻され一息で飛ぶ。11/13 bot）
  quietArmyCalls: true,   // 11/16 owner-2（勝ちの写真）：「味方が追撃に移った」が勝ちの札と釦に重なった（姉川と同じ）
  // 11/15 K338（天王寺の物差し・K315）：右上の地図を戻す。稲生は「少し狭い戦場」（ino_spec_1109）なので半径は天王寺の170でなく120（148×292m の原が収まる）
  mapBack: true, mapRange: 120,
  ownReserve: true,   // 待つ備は layers()（林勢・柴田勢の二陣。林が崩れれば二陣も崩れ、退く段には出さない）。共通の autoReserve と二重にしない（11/13 クラウドC）
  realCap: TOUCH ? 270 : 290,   // 11/17 K358（物差し3：中ほどの軍勢が薄い）：長篠と同じく本物の兵の上限を上げ、柴田の押し合いの中ほどの塊を足す（重さは測って台帳へ）
  reserveLimit: 5,   // K281 陣の厚み：待つ備（depth_reserve.js）の敵の新手は五組まで（七百対千七百の稲生で味方より厚くしすぎない）
  world: {
    noboriBand: 2, blockForm: true, noboriScale: 3,   // 11/15 K292 クラウドし：曇りの田の上の引きで黄の永楽銭の幟が細い線に溶けていた。設楽原（3.1）と同じく幟の帯を太く高く   // 11/14 K292・K297（司令塔：本の見開きの「厚い塊＋家の色の旗の林」）：無名の足軽・鉄砲の二人に一人を幟に・備を厚い四角の塊に（クラウドC）
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物
    ...BASE.world,
    // 時代考証（docs/jidai_kosho_1111.md 4章・K064）：背の旗指物が足軽まで広まるのは元亀・天正の頃。弘治二年の敵の無名の長柄足軽は4人に一本。組旗・隊旗・名のある者・本人の組は残す（割合は復元）。
    ordinaryFlagStride: 4,
    // 畦や用水をまたぐ幹は置かない。両端だけでなく途中も地面に沿う物を残す。
    logFooting(W, x, z, rx, rz) {
      const y = W.heightAt(x, z), ry = W.heightAt(rx, rz);
      if (!Number.isFinite(y) || !Number.isFinite(ry)) return false;
      for (let i = 1; i < 8; i++) {
        const t = i / 8, h = W.heightAt(x + (rx - x) * t, z + (rz - z) * t);
        if (!Number.isFinite(h) || Math.abs(h - (y + (ry - y) * t)) > .12) return false;
      }
      return true;
    },
  },
  // 笠の上だけ通る視線では、田の向こうに敵の印だけが並ぶ。姿の見通しもそろえる。
  enemySignVisible: inoEnemySignVisible,
  enemyTriangleSigns: false, // 共通の刀の印へまとめ、字の三角を二重に出さない。
  introText: () => '弘治二年八月二十四日、昼。信長の弟・信勝を立てて、柴田勝家と林美作守が背いた。柴田勢は東から、林勢は南の田から来る。あなたは名も無い足軽の一人。隊長について行け。',
  introPeople: [
    { id: '信長', name: '織田信長', note: '清洲城の主。家中の多くが弟の信勝に付いた。足軽からは遠い人。' },
    { id: '信勝', name: '柴田勝家', note: '信勝の家老。柴田勢 千を率いる。この日は敵。' },
    { id: '林', name: '林美作守', note: '林勢 七百を率いて名塚の砦へ寄せる。' },
  ],
  // 11/13 K251：初陣は行軍そのものが開戦の溜め。共通の溜め（陣中20秒＋太鼓15秒）で筋書きの時計を三十五秒止めない。
  prelude: false,
  goalVisibleRows: 1,
  goalRowsAhead: false,
  keepBattleSigns: true, // 行き先の印を出す間も、両軍の数と武将の名を残す。
  goalSignTriangle: true, // 画面の外でも矢印へ回さず、縁の▼で示す。
  noFieldMap: true,
  fieldMapRight: false,
  mapMarks: () => null,
  // 11/14 iMac二十二（K080・874×402）：美作守の 6m 前でも、頭上の名札が右上の任務の札に当たって消えた。名のある三人は札の下へ下げてでも名を出す
  nameFamous: ['林美作守', '柴田勝家', '織田信長'],
  hideNameTag: (u) => u.name === '隊長' || COMRADES.includes(u.name) || u.name === '組頭' || !!u.inouNoWord,
  bannerAllowed: (rt, t) => rt.over || !!rt.flags.ending || /討ち取/.test(t),
  speechAllowed: (rt) => !!rt.flags?._mine,
  force(rt) {
    const F = rt?.flags;
    if (!F?.allAlly) { FORCE.a = 700; FORCE.b = 1700; return FORCE; }
    const a = survivorsIn(F.allAlly), a0 = F.allAllyN || 1;
    // 物見も林勢七百の内。出現前は控えとして数え、出現時に人数を回復させない。
    const scouts = F.scoutN || 0;
    const h = survivorsIn(F.haya) + (F.scoutG ? survivorsIn([F.scoutG]) : scouts);
    const h0 = (F.hayaN || 0) + scouts || 1, s = survivorsIn(F.shiba), s0 = F.shibaN || 1;
    // 後詰も七百の内訳。初めに決めた全軍の人数で損耗を量り、合流で討死を戻さない。
    const total = F.allAlly.reduce((n, g) => n + (g?.units.length || 0) + banked(g), 0);
    FORCE.a = round10(Math.max(0, 700 * (1 - (total - a) / a0)));
    FORCE.b = round10(700 * h / h0 + 1000 * s / s0);
    return FORCE;
  },
  // 並ぶ案内と戦う案内を一つずつ。戦闘や段の達成条件は変えない。
  scoutRally(rt) {
    const F = rt.flags, L = F.lead;
    return F.ph === 'scout' && !F.scoutJoined && L?.alive && !L.gone && near(L.pos, rt.player.u.pos) > 8;
  },
  missionHeading(rt) {
    return this.scoutRally(rt) ? '街道で隊長の横に並べ' : INO_GOALS[rt.flags.ph || 'march'] || INO_GOALS.march;
  },
  // これは討ち取りのノルマではなく、今の相手の実人数。段の達成条件は保つ。
  missionProgress(rt) {
    const F = rt.flags;
    const groups = F.ph === 'hayashi' ? F.haya : F.ph === 'shibata' || F.ph === 'push' ? F.shibaLines : null;
    if (this.scoutRally(rt)) return '';
    let n = 0;
    if (F.ph === 'scout' && F.scoutG) {
      for (const u of F.scoutG.units) if (inouEnemyAlive(u)) n++;
    } else if (groups) {
      for (const g of groups) if (g) for (const u of g.units) if (inouEnemyAlive(u)) n++;
    } else return '';
    const foe = F.ph === 'scout' ? '見張り' : F.ph === 'hayashi' ? '林の敵' : '柴田の敵';
    return n ? `${foe} 残り${n}人` : '味方と列を保とう';
  },
  missionSignTarget(rt, range = 30) {
    const F = rt.flags;
    if (this.scoutRally(rt) || !['scout', 'hayashi', 'shibata', 'push'].includes(F.ph)) return null;
    const P = rt.player.u.pos;
    // 少し近い敵が横切っても、今の相手が戦える間は枠を移さない。
    const previous = F.guideEnemy;
    const groups = F.ph === 'scout' ? null : F.ph === 'hayashi' ? F.haya : F.shibaLines;
    if (inouEnemyAlive(previous) && previous.team !== rt.player.u.team &&
        (F.ph === 'scout' ? previous.group === F.scoutG : groups?.includes(previous.group)) &&
        (previous.pos.x - P.x) ** 2 + (previous.pos.z - P.z) ** 2 < range * range) return previous;
    let best = null, bd = range * range;
    for (const u of rt.army.units) {
      if (u.team === rt.player.u.team || !inouEnemyAlive(u) || u.invuln) continue;
      // 物見・林勢・柴田勢の下知に、別の備の兵を混ぜない。
      if (F.ph === 'scout' ? u.group !== F.scoutG :
          !(F.ph === 'hayashi' ? F.haya : F.shibaLines)?.includes(u.group)) continue;
      const d = (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2;
      if (d < bd) { bd = d; best = u; }
    }
    F.guideEnemy = best;
    return best;
  },
  // ピンは段ごとに一つ：ついて行く人・行く所・押し合う所
  missionPin(rt) {
    const t = this.pinTarget(rt);
    if (!t) return pinTo(rt, null);
    return pinTo(rt, t.pos, t.label, t.enemy || t.unit || null);
  },
  pinTarget(rt) {
    const F = rt.flags, L = F.lead?.alive && !F.lead.gone ? F.lead : F.sakumaU?.alive && !F.sakumaU.gone ? F.sakumaU : null;
    if (this.scoutRally(rt)) return regroupTarget(F, L);
    switch (F.ph) {
      case 'march': case 'van': return regroupTarget(F, L);
      case 'scout': case 'hayashi': case 'shibata': case 'push': {
        // 11/18 K365 クラウド k365-cloud-50（稲生の倒れ・中学生 bot 今の main で5回中5回）：柴田の段で印が「一番近い柴田勢（距離の限り無し）」を指し、
        //   柴田勢が北（z −36）で寄せの合図を待つ三十六秒に、本人を味方の列（z 15）から五十五m 北の柴田勢の只中へ一人で呼び込んでいた（倒れは三回とも z −37〜−48）。
        //   寄せの合図の前は味方の列（組頭）を、合図の後も三十m 内の柴田勢だけを指す（遠ければ組頭へ戻す）
        if (F.ph === 'shibata' && !F.shibaPushT) return regroupTarget(F, L);
        // 三十m 外でも同じ任務の敵へ進む。敵が残っているのに組頭へ戻さない。
        const e = this.missionSignTarget(rt, F.ph === 'shibata' ? 30 : Infinity);
        if (e) return { pos: e.pos, label: F.ph === 'scout' ? '敵の見張り' : F.ph === 'push' || F.ph === 'shibata' ? '柴田勢' : '林勢', enemy: e };
        return regroupTarget(F, L);
      }
      case 'join': return F.sakumaU?.alive && !F.sakumaU.gone ? { pos: F.sakumaU.pos, label: '佐久間隊', unit: F.sakumaU } : regroupTarget(F, L);
      case 'retreat': return { pos: NAZUKA_PT, label: '名塚砦' };
      case 'rally': return F.nobuU?.alive && !F.nobuU.gone ? { pos: F.nobuU.pos, label: '織田信長', unit: F.nobuU } : { pos: NAZUKA_PT, label: '名塚砦' };
      case 'after': return F.shinrokuU?.alive && !F.shinrokuU.gone && !F.shinMet ? { pos: F.shinrokuU.pos, label: '新六', unit: F.shinrokuU } : F.afterTarget || regroupTarget(F, L);
      default: return regroupTarget(F, L);
    }
  },

  setup(rt) {
    const F = rt.flags, W = rt.world;
    Object.assign(FORCE, { a: 700, b: 1700 });
    inouCommon(rt);
    F.groups = []; F.holdPlayer = false; F.ph = 'march'; F.phT = 0; F.dinT = 2; F.inLine = 0; F.lineT = 0;
    const fixed = true;
    // 自分の組：隊長と足軽七人（弥助・源太・新六）。主人公は列の後ろ
    F.kumi = allyGroup(rt, { name: '隊長', anchor: { x: 12, z: 124 }, facing: Math.PI, width: 1, aggro: 6, speed: 2.8, order: 'hold', noRout: true, noFrontline: true, fixed },
      [{ type: 'samurai', n: 1, o: { name: '隊長', invuln: true, keep: true, horse: false } }]);
    F.lead = F.capU = F.kumi.units[0];
    F.kumiLeader = F.capU; F.bossName = '隊長';
    F.mates = allyGroup(rt, { name: '足軽', fullStrength: true, anchor: { x: 12, z: 129 }, facing: Math.PI, width: 4, aggro: 0, speed: 2.8, noAI: true, noRout: true, order: 'hold', formation: 'line', dmgMult: 0.5, defMult: 1.2, fixed },
      [...['弥助', '源太'].map((name) => ({ type: 'ashigaru', n: 1, o: { name, keep: true, invuln: true } })), { type: 'ashigaru', n: 4 }]);
    F.yasukeU = F.mates.units.find((u) => u.name === '弥助');
    // 新六は一人の組（手負うて下がる所を別に動かす）。それまでは組の左に付いて歩く
    F.shinG = allyGroup(rt, { name: '新六', anchor: { x: 9, z: 130 }, facing: Math.PI, width: 1, aggro: 0, speed: 2.8, noAI: true, noRout: true, order: 'hold', fixed },
      [{ type: 'ashigaru', n: 1, o: { name: '新六', keep: true, invuln: true } }]);
    F.shinrokuU = F.shinG.units[0];
    // 11/13 K251：自分の組は隊長がその場で下知する。総大将（遠くの信長）からの使番を待たせない（待つと行軍で列が一歩も出ず、物見まで二分立ったままになっていた）
    for (const g of [F.kumi, F.mates, F.shinG]) g.directOrders = true;
    // 前衛の味方（三組）：初めは五十m 先に立つ。前衛に合流すると一つの小さな戦線になる
    F.van = [5, 19, 26].map((x) => allyGroup(rt, { name: '味方の足軽', fullStrength: true, anchor: { x, z: 44 }, facing: Math.PI, width: 5, aggro: 0, speed: 2.8, noAI: true, noRout: true, order: 'hold', formation: 'line', dmgMult: 0.5, defMult: 1.15, fixed },
      [{ type: 'ashigaru', n: N(7), o: { flagScale: 1 } }, { type: 'samurai', n: 1 }]));
    // 12/06 iMac K78（kaito「兵がまばら・敵先手が押し寄せ両軍が密集してぶつかる」）：天王寺と同じ数えで始めの三十秒、本人の六十m 内で斬り合う兵 0・八十m 内の敵 0
    //   （隊長について行く手ほどき）。関ヶ原の霧の物見と同じ形で、道の左の脇（本人の前 五十m）に林方の物見と信長方の物見の小勢が大きな旗を立てて
    //   始めから斬り合う（本人へは来ない：持ち場に縛り、寄る輪は十四m・刃は浅く長く）。七十秒か手ほどきが済めば林方の物見は北へ退く。数は上限の内（keepReal は二十二人だけ）
    {
      const at = { x: -6, z: 86 };
      const mk = (team, name, dx) => (team ? enemyGroup : allyGroup)(rt, { ...(team ? { faction: 'nobukatsu', fleeDir: { x: 0, z: -1 } } : {}), name, anchor: { x: at.x + dx, z: at.z }, facing: team ? 0 : Math.PI,
        width: 5, noRout: true, order: 'attack', aggro: 12, seekRange: 14, morale: 100, dmgMult: 0.3, defMult: 1.3, guard: true, speed: 2.6 },
        (team ? HAYA : (l) => l)([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 1, o: { flagScale: 2.1 } }, { type: 'ashigaru', n: team ? N(8) : N(11) }]));
      F.skirm = [mk(1, '林の物見', -3), mk(0, '信長方の物見', 3)];
      for (const g of F.skirm) { if (!g) continue; g._noShed = true; g.dmgMultPlayer = 0.2; for (const u of g.units) u.keepReal = true; }
    }
    // 佐久間隊（右）：組頭が隊長の代わりに主人公らを呼ぶ
    F.sakuma = allyGroup(rt, { name: '佐久間隊', fullStrength: true, anchor: { x: 33, z: 40 }, facing: Math.PI, width: 5, aggro: 0, speed: 2.8, noAI: true, noRout: true, order: 'hold', formation: 'line', dmgMult: 0.5, defMult: 1.15, fixed },
      [{ type: 'samurai', n: 1, o: { name: '組頭', invuln: true, keep: true, horse: false } }]);
    F.sakumaU = F.sakuma.units[0];
    // 林勢（四組・三十余り）：前衛の三十m 先。林美作守は列の後ろで馬上、大旗を立てる
    // 11/14 K078（kaito「陣形対陣形になっていない・兵がまばら」）：林勢の四組と前衛の味方は、組の間を空けず一本の戦線に並べる（16m おきの点だった）
    F.haya = [5, 11, 17, 23].map((x) => {
      const g = enemyGroup(rt, { faction: 'nobukatsu', name: '林勢', anchor: { x, z: 6 }, facing: 0, fleeDir: { x: 0, z: -1 }, width: 5, noRout: true, noAI: true, formation: 'line', morale: 80, dmgMult: 0.4, order: 'hold', aggro: 0, speed: 3, fixed },
        HAYA([{ type: 'ashigaru', n: N(6), o: { flagScale: 1 } }, { type: 'ashigaru', n: N(2) - 1 }, { type: 'bow', n: 1 }, { type: 'samurai', n: 1 }]));
      // 控えの弓は下知まで射かけない。noAI だけでは兵個々の射撃判断は止まらない。
      g.fire = false;
      F.groups.push(g); return g;
    });
    F.hayaBoss = enemyGroup(rt, { faction: 'nobukatsu', name: '林美作守', anchor: { x: 16, z: -12 }, facing: 0, width: 3, noRout: true, noAI: true, order: 'hold', aggro: 0, morale: 100, fixed },
      // 11/15 K338（天王寺の物差し）：美作守の周りに騎馬の供二騎（柴田勝家と同じく、名のある将は馬の供を連れて立つ）
      HAYA([{ type: 'busho', n: 1, o: { name: '林美作守', invuln: true, keep: true, horse: true } }, { type: 'cavalry', n: 2 }, { type: 'samurai', n: 3 }]));
    F.groups.push(F.hayaBoss);
    F.hayaBossU = F.hayaBoss.units.find((u) => u.name === '林美作守');
    F.hayaBossU.onWound = scriptedWound;
    F.haya.push(F.hayaBoss);
    F.hayaN = aliveIn(F.haya);
    F.scoutN = 6;
    // 林の大旗（倒れる旗）
    F.hayaFlag = nobori(W, 16 + 2, -14, 'nobukatsu', 7.5); rt.scene.add(F.hayaFlag);
    // 柴田勢（横の奥・東）：初めは百m 余り奥。林勢が崩れた後に鬨とともに寄せる。林勢より多く、列が厚い
    F.shibaLines = [-10, -2, 6, 14, 22, 30].map((x, i) => {   // 11/14 K078：八m おきの厚い一本の列（16m おきでは組の間に十m の穴）
      const g = enemyGroup(rt, { faction: 'nobukatsu', name: '柴田勢', anchor: { x: x - 20, z: -110 - (i % 2) * 3 }, facing: 0, fleeDir: { x: -1, z: -1 }, width: 6, noRout: true, noAI: true, formation: 'line', morale: 100, dmgMult: 0.5, defMult: 1.2, order: 'hold', aggro: 0, speed: 2.6, fixed },
        SHIBA_SET([{ type: 'ashigaru', n: N(8) - 1 }, { type: 'bow', n: 1 }, { type: 'ashigaru', n: N(2), o: { flagScale: 1 } }, { type: 'samurai', n: 1 }]));
      g.fire = false;
      g.lineX = x; F.groups.push(g); return g;
    });
    F.shibaG = enemyGroup(rt, { faction: 'nobukatsu', name: '柴田勝家', anchor: { x: -10, z: -124 }, facing: 0, fleeDir: { x: -1, z: -1 }, width: 3, noRout: true, noAI: true, order: 'hold', aggro: 0, morale: 100, dmgMult: 0.8, fixed },
      SHIBA_SET([{ type: 'busho', n: 1, o: { name: '柴田勝家', invuln: true, keep: true, horse: true } }, { type: 'cavalry', n: 2, o: { invuln: true } }, { type: 'samurai', n: 4, o: { invuln: true } }]));
    F.shibaU = F.shibaG.units.find((u) => u.name === '柴田勝家');
    F.shibaU.onWound = scriptedWound;
    F.groups.push(F.shibaG);
    F.shibaFlag = nobori(W, -8, -126, 'kari', 7.5); rt.scene.add(F.shibaFlag);
    F.shiba = [...F.shibaLines, F.shibaG];
    F.shibaN = aliveIn(F.shiba);
    // 信長の一団：遠く（七十m 余り西）を通るだけ。後で名塚の前へ駆けつける
    F.nobuG = allyGroup(rt, { name: '信長の旗本', fullStrength: true, anchor: { x: -66, z: 30 }, facing: Math.PI, width: 4, aggro: 0, speed: 3.2, noAI: true, noRout: true, order: 'hold', fixed },
      [...(rt.G.lord ? [] : [{ type: 'busho', n: 1, o: { name: '織田信長', invuln: true, keep: true, horse: true, flag: 'oda' } }]),
        { type: 'samurai', n: 1, o: { name: '森可成', invuln: true, keep: true } }, { type: 'cavalry', n: 3, o: { invuln: true } },
        { type: 'samurai', n: 1, o: { name: '黒田半平', invuln: true, keep: true } },
        { type: 'samurai', n: 1, o: { name: '口中杉若', invuln: true, keep: true, horse: false } },
        { type: 'samurai', n: 1, o: { name: '織田造酒丞', invuln: true, keep: true } },
        { type: 'samurai', n: 3, o: { invuln: true } }]);
    F.nobuU = F.nobuG.units.find((u) => u.name === '織田信長') || null;
    F.hanbeiU = F.nobuG.units.find((u) => u.name === '黒田半平');
    F.nobuFlag = nobori(W, -64, 34, 'oda', 6.5); rt.scene.add(F.nobuFlag);
    F.allAlly = [F.kumi, F.mates, F.shinG, ...F.van, F.sakuma, F.nobuG];
    // 11/14 K078・K285：筋書きの備は本人から遠くても外さない（待つ備の上限の刈り込みで、柴田勢の西の二組が開戦前に消えて一人になっていた）
    for (const g of [...F.allAlly, ...F.haya, ...F.shiba]) { g.n0 = aliveIn([g]); for (const u of g.units) u.keepReal = true; }
    // 後から来る森の手と山田も七百の内。登場で人数を増やさず、討死は数から引く。
    F.allAllyN = aliveIn(F.allAlly) + N(9) + 2 + 1 + 3;   // 12/10 佐々孫介の手（三人）も七百の内
    rt.obj('main', INO_GOALS.march, 'main');
    this.march(rt);
  },

  // 戦の途中の保存（battle_checkpoint.js・K211 kaito「途中が全部消えるのは最悪」）：柴田の前進（shibata）・名塚へ退く（retreat）・殿が来て向き直る（rally）の始まりから続ける。
  //   林勢との押し合いまでの済み（物見・隊長の討死・佐久間隊への合流・林の大旗）は音もなく済ませる
  checkpointStep(rt) { const ph = rt.flags.ph; return ph === 'shibata' || ph === 'retreat' || ph === 'rally' ? ph : -1; },
  resumeSteps: [
    ['shibata', function (rt) {
      const F = rt.flags, C = F.capU;
      F.scoutBack = true; F.scoutJoined = true; F.joined = true; F.hayaDown = true; F.contactT = rt.t;
      if (C?.alive) { F.capDead = true; C.invuln = false; C.hp = 0; rt.army.despawn(C); }
      if (F.sakumaU) F.lead = F.sakumaU;
      for (const g of [F.scoutG, ...(F.haya || [])]) if (g) for (const u of g.units.slice()) if (u.alive) rt.army.despawn(u);
      this.shibata(rt);
    }],
    ['retreat', function (rt) { this.retreat(rt); }],
    ['rally', function (rt) { this.rally(rt); }],
  ],
  resumeAt(rt, step) {
    const P = step === 'shibata' ? { x: 12, z: 22 } : step === 'retreat' ? { x: 12, z: 40 } : step === 'rally' ? NAZUKA_PT : null;
    return P ? { x: P.x, z: P.z } : null;
  },
  // 段を変える（右上の一行が変わる）
  go(rt, ph) {
    const F = rt.flags;
    if (F.ph === ph || F.ending && ph !== 'after') return;
    F.ph = ph; F.phT = rt.t;
    // 途中から続ける時（checkpoint）も、隊長の手ほどきの止めた味方の道譲りを戻す
    if (F.tut && ph !== 'march') { F.tut = null; F.tutDone = true; if (rt.world.def) rt.world.def.yieldAlliedFoot = F.tutYield; if (F.capU?.baseSpeed != null) F.capU.speed = F.capU.baseSpeed; }
    rt.obj('main', this.missionHeading(rt), 'main');
  },
  sayIf(rt, ph, t, who, s, d = 3) {
    // 同じ段へ入り直しても、前の段で予約した号令は持ち越さない。
    const F = rt.flags, phT = F.phT;
    rt.after(t, () => { if (rt.flags === F && F.phT === phT && F.ph === ph && !rt.over) say(rt, who, s, d); });
  },
  moveG(g, dest, speed, then) {
    if (!live(g)) return;
    if (g.inouRetiring) { g.inouRetiring = false; g.retreatOnly = false; g.peaceful = false; for (const u of g.units) u.noTarget = false; }
    // 移動の下知では古い斬り合いを切る。
    g.focus = null;
    for (const u of g.units) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.watch = null; u.moveTo = null; u.aiT = 0; }
    g.order = 'move'; g.dest = { ...dest }; if (speed) g.speed = speed; g.anchor = { ...dest };
    g.onArrive = (q) => { if (then === 'attack') this.fight(q); else q.order = then || 'hold'; };
  },
  fight(g, aggro = 14) {
    if (!live(g)) return;
    if (g.inouRetiring || g.peaceful) { g.inouRetiring = false; g.retreatOnly = false; g.peaceful = false; for (const u of g.units) u.noTarget = false; }
    g.fire = true; g.noAI = false; g.order = 'attack'; g.aggro = aggro; g.seekRange = 26; g.onArrive = null;
  },
  // 整然と退く隊は、通常の移動中の敵探しへ戻さず、旗と同じ退路を進む。
  retireG(g, dest, speed, exposed = false) {
    if (!live(g)) return;
    g.inouRetiring = true; g.retreatOnly = true; g.peaceful = true;
    // 攻撃対象から外した新六や退く旗本も、持ち場に着いた人数へ数える。
    g.arriveNoncombat = true;
    g.noAI = true; g.routing = false; g.routed = false; g.focus = null; g.aggro = 0; g.fire = false;
    g.anchor = { ...g.center() }; g.dest = { ...dest };
    g.path = [[dest.x, dest.z]]; g.pathIdx = 0; g.order = 'path'; g.speed = speed;
    g.onArrive = (q) => { q.order = 'hold'; q.path = null; q.aggro = 0; };
    // 手負いの離脱は残し、戦える兵は古い敗走を止めて整然と下がる。
    for (const u of g.units) { if (!u.woundOut && !u.rearWound && !u.downed) { u.fleeing = false; u.moraleFleeDir = null; u.fright = 0; u.backUntil = 0; } u.noTarget = !exposed; u.target = null; u.atk = null; u.swing = null; u.bind = null; u.watch = null; u.moveTo = null; u.aiT = 0; }
  },

  // 0:00 行軍：隊長「おい、そこの者。槍を持て。」→ 列の後ろについて北へ。遠くを信長の一団が通る
  march(rt) {
    const F = rt.flags, s = (t, w, x, d) => this.sayIf(rt, 'march', t, w, x, d);
    sfx('tramp', 0.6);
    // 11/13 K251（kaito 11/12「入れた人の九割が初日に辞める→起動から最初の斬り合いまで60秒以内」）：
    //   行軍を二分から二十秒余りに詰める。台詞と信長の一団は残し、間だけを縮める（物見は 22 秒・遅くても 40 秒）。
    // 11/25 K654（kaito「上司・先輩が『ついてこい』と導き、その人を通じて操作を覚える」）：
    //   隊長が先に歩き、着いたら振り向いて槍を掲げて呼ぶ。本人が来るまで待ち、来たら次（歩く→走る→突く→受ける）。
    //   遅れたら隊長が戻って来て呼ぶ。字の札・ボタンは足さず、隊長の動きと声だけ（tutor() が update から回す）。
    s(1, '隊長', 'おい、そこの者。槍を持て。', 2.4);
    s(3.4, '隊長', 'わしについて来い。', 2);
    // 手ほどきの間は、本人の歩みに味方が肩を引く動き（yieldAlliedFoot）を止める。すぐ後ろの本人へ隊長が道を譲り続け、本人の周りを回って先へ進めなかった
    if (rt.world.def) { F.tutYield = rt.world.def.yieldAlliedFoot; rt.world.def.yieldAlliedFoot = false; }
    F.tut = { step: 'walk', walking: true, t0: rt.t, callT: rt.t + 2, said: {}, wp: { x: 12, z: 110 }, speed: 2.6 };
    rt.after(3.4, () => { if (F.ph === 'march' && F.tut?.step === 'walk') this.tutWalk(rt); });
    // 遠くを信長の一団が通る（会話なし。名前は一瞬だけ）
    rt.after(10, () => { if (live(F.nobuG)) { this.moveG(F.nobuG, { x: -66, z: 120 }, 3.2); sfx('gallop', 0.4); } });
    s(13, '足軽', '……殿がお見えだ。', 2.4);
    rt.after(16, () => { if (F.ph === 'march') sfx('horagai', 0.4); });
    // 合流していない本人の「ついていけ」を、待ち時間だけで済ませない。
    // 遅れて来た場合は update で合流を拾う。
  },

  // K654 隊長の手ほどき：歩く先へ組を動かす（隊長が前・組の者は五m 後ろ）
  tutWalk(rt) {
    const F = rt.flags, T = F.tut;
    if (!T) return;
    T.walking = true; T.backing = false; T.lastW = null; T.chkT = rt.t + 1.5;
    // 前の回り道の覚え（army_move の足止まりの回り込み）を捨て、まっすぐ行き先へ
    if (F.capU) F.capU.stk = null;
    // 走る段は隊長の足そのものを速める（組の速さだけでは隊長が歩きのまま）。組の者は隊長を追い越さないよう一拍おいて、隊長より遅く
    const C = F.capU;
    if (C) { if (C.baseSpeed == null) C.baseSpeed = C.speed; C.speed = T.step === 'run' ? Math.max(C.baseSpeed, 4.2) : C.baseSpeed; }
    this.moveG(F.kumi, T.wp, T.speed);
    // 道を辿る下知で歩かせる（移動の下知では、すぐ後ろに立つ本人の周りを回り続けた）
    const g = F.kumi; g.path = [[T.wp.x, T.wp.z]]; g.pathIdx = 0; g.order = 'path';
    g.onArrive = (q) => { q.order = 'hold'; q.path = null; T.walking = false; };
    rt.after(1.5, () => { if (F.tut === T && T.walking) this.moveG(F.mates, { x: T.wp.x, z: T.wp.z + 6 }, T.step === 'run' ? 3.2 : 2.2); });
  },
  // その場で立ち止まる（持ち場を今の足もとへ。古い行き先へ本人を突き抜けて歩かない）
  tutHold(rt) {
    const F = rt.flags, C = F.capU, g = F.kumi;
    if (!C || !live(g)) return;
    g.order = 'hold'; g.onArrive = null; g.anchor = { x: C.pos.x, z: C.pos.z }; g.dest = { x: C.pos.x, z: C.pos.z };
    C.moveTo = null; C.stk = null;
  },
  // 隊長を本人へ向け、槍を掲げて呼ぶ（手招きの代わり）。声は八秒に一度まで
  tutCall(rt, text, d = 1.8) {
    const F = rt.flags, T = F.tut, C = F.capU, P = rt.player.u;
    if (!C?.alive || !live(F.kumi)) return;
    F.kumi.facing = Math.atan2(P.pos.x - C.pos.x, P.pos.z - C.pos.z);
    if (rt.t < T.callT) return;
    T.callT = rt.t + 8;
    C.cheer = 1.4;
    if (text) say(rt, '隊長', text, d);
  },
  tutNext(rt, step) {
    const F = rt.flags, T = F.tut;
    T.step = step; T.t0 = rt.t; T.callT = rt.t + 1.6; T.ok = 0;
    if (step === 'run') {
      say(rt, '隊長', 'よし。次は走るぞ！　遅れるな！', 2.4);
      T.wp = { x: 12, z: 94 }; T.speed = 4.2;
      rt.after(1.2, () => { if (F.tut === T && T.step === 'run') this.tutWalk(rt); });
      this.sayIf(rt, 'march', 4.5, '弥助', '初陣か？　列を離れるなよ。', 2.2);
    } else if (step === 'thrust') {
      if (F.capU?.baseSpeed != null) F.capU.speed = F.capU.baseSpeed;
      say(rt, '隊長', '息を整え、槍で突け。', 2.6);
      rt.after(2.2, () => { if (F.tut === T && T.step === 'thrust') say(rt, '源太', '槍を前に出しすぎるな。腰で突け。', 2.4); });
      T.callT = rt.t + 5;
    } else if (step === 'guard') {
      say(rt, '隊長', 'よし！　構えて刃を受けよ。', 2.8);
    } else if (step === 'done') {
      F.tut = null; F.tutDone = true;
      if (rt.world.def) rt.world.def.yieldAlliedFoot = F.tutYield;
      if (F.capU?.baseSpeed != null) F.capU.speed = F.capU.baseSpeed;
      if (live(F.kumi)) F.kumi.facing = Math.PI;
      if (T.guarded) say(rt, '隊長', 'それでよい。', 1.4);
      this.moveG(F.mates, { x: 12, z: 98 }, 2.8);
      rt.after(T.guarded ? 1.6 : 0.2, () => { if (F.ph === 'march' && rt.flags === F) this.scout(rt); });
    }
  },
  // update から毎コマ：突き・受けは一コマの事なので、その場で拾う
  tutWatch(rt, dt) {
    const F = rt.flags, T = F.tut, p = rt.player;
    if (!T || F.ph !== 'march') return;
    if (T.step === 'thrust' && p.u.swing && rt.t - T.t0 > 1) { T.did = true; this.tutNext(rt, 'guard'); return; }
    if (T.step === 'guard') { T.ok = p.guard ? (T.ok || 0) + dt : 0; if (T.ok > 0.5) { T.guarded = true; this.tutNext(rt, 'done'); } }
  },
  // 0.25 秒ごと：隊長が先に歩き、着いたら振り向いて呼ぶ。遅れたら戻って来る
  tutor(rt) {
    const F = rt.flags, T = F.tut, C = F.capU, P = rt.player.u;
    if (!T || F.ph !== 'march' || !C?.alive || !live(F.kumi)) return;
    const d = near(C.pos, P.pos);
    // 本人が南の道から歩いて入り終える（隊長の十八m 内）まで、呼ばずに待つ
    if (!T.met) { if (d < 18 || rt.t > 10) T.met = true; else return; }
    // 何もできずに止まらない：突く・受けるの教えは十三秒、行軍の全部は七十五秒まで
    if (rt.t > 75) { this.tutNext(rt, 'done'); return; }
    if (T.step === 'walk' || T.step === 'run') {
      if (T.walking) {
        // 歩いている間に二十四m 離れたら、隊長が立ち止まって戻る
        if (d > 24 && rt.t - T.t0 > 3) { T.walking = false; this.tutHold(rt); return; }
        // すぐ後ろに本人が付くと、隊長が本人の周りを回って進めない事がある。一秒半進まなければ、本人から離れる斜め前へ一歩外して歩き直す
        const w = near(C.pos, T.wp);
        if (!(T.chkT > rt.t)) {
          if (T.lastW != null && T.lastW - w < 0.8 && d < 3.5 && w > 3) {
            const g = F.kumi, sx = C.pos.x >= P.pos.x ? 1 : -1, fx = T.wp.x - C.pos.x, fz = T.wp.z - C.pos.z, fl = Math.hypot(fx, fz) || 1;
            const side = { x: C.pos.x + fx / fl * 3 + sx * 2.5, z: C.pos.z + fz / fl * 3 };
            C.stk = null; C.moveTo = null;
            g.path = [[side.x, side.z], [T.wp.x, T.wp.z]]; g.pathIdx = 0; g.order = 'path'; g.anchor = { ...side }; g.dest = { ...T.wp };
          }
          T.lastW = w; T.chkT = rt.t + 1.5;
        }
        return;
      }
      // 戻る隊長は本人の十m 手前で止まる（本人へ歩き当たると、隊長が本人の周りを回り続けた）
      if (T.backing) { if (d < 10 || F.kumi.order === 'hold') { T.backing = false; this.tutHold(rt); } else return; }
      const atWp = near(C.pos, T.wp) < 3;
      if (atWp && d < 7) { this.tutNext(rt, T.step === 'walk' ? 'run' : 'thrust'); return; }
      if (!atWp && d < 8) { this.tutWalk(rt); return; }
      if (d > 22) {
        T.backing = true;
        const k = 8 / d;
        T.back = { x: P.pos.x + (C.pos.x - P.pos.x) * k, z: P.pos.z + (C.pos.z - P.pos.z) * k };
        this.moveG(F.kumi, T.back, 3.4);
        F.kumi.onArrive = (q) => { q.order = 'hold'; };
        T.callT = rt.t; this.tutCall(rt, '何をしておる！　こっちじゃ！', 2);
        return;
      }
      this.tutCall(rt, T.said.come ? '来い！' : 'こっちじゃ。来い！');
      T.said.come = true;
      return;
    }
    // 突く・受ける：隊長は本人の方を向いて待つ。遠ければ呼び、二十m を超えたら戻る
    if (T.backing) { if (d < 9 || F.kumi.order === 'hold') { T.backing = false; this.tutHold(rt); } return; }
    if (d > 20 && F.kumi.order === 'hold') {
      T.backing = true;
      const k = 7 / d;
      this.moveG(F.kumi, { x: P.pos.x + (C.pos.x - P.pos.x) * k, z: P.pos.z + (C.pos.z - P.pos.z) * k }, 3.4);
      F.kumi.onArrive = (q) => { q.order = 'hold'; };
      return;
    }
    if (F.kumi.order !== 'hold') return;
    if (rt.t - T.t0 > 13) { this.tutNext(rt, T.step === 'thrust' ? 'guard' : 'done'); return; }
    this.tutCall(rt, d > 9 ? 'こっちへ来い！' : T.step === 'thrust' ? '突け！　腰で突け！' : '構えよ！　刃を受けよ！');
  },

  // 11/13 K251：物見は行軍の間に見えない所から出し、列の十数m 先（z 84）で待たせる。
  //   K654：隊長の手ほどきの間は出さず、手ほどきが済んだ時（物見の段の始め）に出す（手ほどきの間に本人が物見へ駆けて討ち尽くさない）
  //   兵は目の届かない所に生まれるので、物見の段で出すと七十m 先から歩いて来るのを待つ事になっていた。
  scoutSpawn(rt) {
    const F = rt.flags, P = rt.player.u;
    if (F.scoutG) return;
    F.scoutG = enemyGroup(rt, { faction: 'nobukatsu', name: '林の物見', anchor: { x: 12, z: 60 }, facing: 0, fleeDir: { x: 0, z: -1 }, width: 4, noRout: true, noAI: true, order: 'move', dest: { x: 12, z: 84 }, aggro: 0, speed: 2.8, dmgMult: 0.25, morale: 60, fixed: true },
      HAYA([{ type: 'ashigaru', n: F.scoutN }]));
    for (const u of F.scoutG.units) { u.hp = u.maxHp = Math.max(22, P.dmg * 2); u.cdBase *= 1.6; }
    F.scoutG.onArrive = (q) => { if (F.ph === 'scout') this.fight(q, 16); else q.order = 'hold'; };
    F.groups.push(F.scoutG);
  },
  // 0:22 物見との初めての斬り合い（六対六ほど。横でも味方が戦う）
  scout(rt) {
    const F = rt.flags, P = rt.player.u;
    F.scoutJoined = false;
    this.go(rt, 'scout');
    const phT = F.phT;
    if (!F.scoutG) this.scoutSpawn(rt);
    // 先に着いて待っていた物見は、すぐ斬り掛かる。まだ歩いていれば着いた所で掛かる。
    if (F.scoutG.order === 'hold') this.fight(F.scoutG, 16);
    else F.scoutG.onArrive = (q) => this.fight(q, 16);
    say(rt, '隊長', '前に敵の物見がおる！', 2.4);
    // 終戦・入り直し・物見の撤収後には、古い組へ構え直しを命じない。
    rt.after(2.6, () => { if (rt.over || rt.flags !== F || F.phT !== phT || F.ph !== 'scout' || F.scoutBack) return; say(rt, '隊長', '槍、構え！', 2); sfx('taiko', 0.9); this.fight(F.mates, 12); this.fight(F.kumi, 10); });
  },
  // 3:30 敵の小隊が退く →「追うな！ 隊列を崩すな！」
  scoutBack(rt) {
    const F = rt.flags;
    if (F.scoutBack) return;
    // 味方が物見を退けても、列に加わらない本人の任務は済ませない。
    if (!F.lead?.alive || near(F.lead.pos, rt.player.u.pos) > 16 && rt.t - F.phT < 100) return;   // 11/13 K203：100秒たてば本人が遠くても物見は退く
    F.scoutBack = true;
    if (live(F.scoutG)) { const g = F.scoutG; g.routing = true; g.order = 'retreat'; g.dest = { x: 12, z: -60 }; g.fleeDir = { x: 0, z: -1 }; g.fleeSet = true; g.speed = 3.6; g.aggro = 0; g.focus = null; g.fire = false; g.onArrive = null; for (const u of g.units) { if (u.moraleFleeDir) { u.moraleFleeDir.x = g.fleeDir.x; u.moraleFleeDir.z = g.fleeDir.z; } u.noTarget = true; u.target = null; u.atk = null; u.swing = null; u.bind = null; u.watch = null; u.moveTo = null; } }
    say(rt, '隊長', '追うな！　隊列を崩すな！', 2.8);
    for (const g of [F.mates, F.kumi]) if (live(g)) this.retireG(g, g.center(), g.speed, true);
    this.go(rt, 'van');
    // 11/15 K294 山場「大将の突撃で敵が崩れる」：信長の旗本は南の (-66,120) で待ち、隊長の討死の時に美作守から百五十m あった。着くまでに林勢が二〜七人まで斬り減り、崩れが見えなかった。前衛の段から西の脇（味方の列の後ろ）まで寄せて待たせる（クラウドし）
    rt.after(8, () => { if (!rt.G.lord && live(F.nobuG) && !F.hayaDown && (F.ph === 'van' || F.ph === 'hayashi')) this.moveG(F.nobuG, { x: -22, z: 30 }, 3.2); });
    rt.after(3.5, () => { this.moveG(F.kumi, { x: 12, z: 50 }, 2.8); this.moveG(F.mates, { x: 12, z: 54 }, 2.8); });
    this.sayIf(rt, 'van', 6, '隊長', '前衛に合流するぞ。ついて来い。', 2.6);
    rt.after(13, () => { if (F.ph === 'van' && !F.manySaid) { F.manySaid = true; say(rt, '弥助', '……多いな。', 2.2); } });   // 12/06 K78：前衛の段を詰めたので声も先へ（30→13・34→18秒）
    this.sayIf(rt, 'van', 18, '足軽', '奥の雁金の旗……あれが柴田か。', 2.8);
    rt.after(58, () => { if (F.ph === 'van' && F.lead?.alive && near(F.lead.pos, rt.player.u.pos) < 14) this.hayashi(rt); });
  },

  // 5:00 林勢と接触（味方二十余り・敵三十余り）。主人公は隊長のすぐ後ろ。隊長の「押せ」「左へ寄れ」「下がれ」
  hayashi(rt) {
    const F = rt.flags;
    this.go(rt, 'hayashi');
    F.contactT = rt.t;
    sfx('taiko', 1); rt.after(0.5, () => sfx('taiko', 0.9));
    rt.army.play('toki', { x: 12, z: 30 }, 1.4);
    for (const g of F.haya) if (g !== F.hayaBoss) { this.moveG(g, { x: g.anchor.x, z: 26 }, 2.8, 'attack'); }
    for (const g of [...F.van, F.mates, F.kumi]) this.moveG(g, { x: g === F.mates || g === F.kumi ? 12 : g.anchor.x, z: 34 }, 2.8, 'attack');
    say(rt, '隊長', '押せ！', 1.8);
    const s = (t, w, x, d) => this.sayIf(rt, 'hayashi', t, w, x, d);
    s(14, '隊長', '左へ寄れ！　列を詰めよ！', 2.4);
    rt.after(14, () => { if (F.ph === 'hayashi' && live(F.kumi)) { F.kumi.anchor = { x: 8, z: F.kumi.anchor.z }; } });
    s(28, '隊長', '一歩下がれ！　槍を揃えよ！', 2.6);
    s(38, '隊長', '前へ！', 1.8);
    // 5:50 新六が斬られる（倒れず、手負いで下がる）
    rt.after(48, () => {
      const S = F.shinrokuU;
      if (F.ph !== 'hayashi' || !S?.alive) return;
      F.shinHurtT = rt.t;
      say(rt, '新六', 'ぐっ……！', 1.6);
      S.hp = Math.max(1, S.maxHp * 0.2); S.noTarget = true; S.invuln = true; S.target = null;
      // 負傷後は敵探しと射撃も止め、手負いのまま後ろへ離脱する。
      this.retireG(F.shinG, { x: S.pos.x + 4, z: S.pos.z + 22 }, 1.0);
      rt.after(1.6, () => say(rt, '弥助', '新六が斬られた！', 2));
    });
    // 6:30 隊長が敵の槍を受けて倒れる
    rt.after(48, () => { if (F.ph === 'hayashi') this.capDown(rt); });
  },
  capDown(rt) {
    const F = rt.flags, C = F.capU;
    if (F.capDead || !C?.alive) return;
    F.capDead = true;
    let k = null, bd = 30;
    for (const u of rt.army.units) if (u.team === 1 && u.alive && !u.gone && near(u.pos, C.pos) < bd) { bd = near(u.pos, C.pos); k = u; }
    C.invuln = false; C.inouNoWord = true;
    rt.army.play('eshout', C.pos, 1.2);
    rt.army.kill(C, k);
    rt.after(0.8, () => say(rt, '弥助', '隊長！', 1.8));
    rt.after(3.2, () => say(rt, '組頭', 'そこの連中！　こっちへ来い！', 2.6));
    rt.after(3.4, () => { F.lead = F.sakumaU; this.go(rt, 'join'); });
    // 11/14 K078：信長の旗本は隊長の討死の時から西の空いた脇を回って美作守へ寄せる（合流を待ってから百五十m 歩かせると、林の段が四分を超えた）
    rt.after(4, () => { const B = F.hayaBossU; if (!rt.G.lord && B?.alive && live(F.nobuG) && !F.hayaDown) this.moveG(F.nobuG, { x: Math.min(B.pos.x, -8), z: B.pos.z + 6 }, 7); });
    // 弥助・源太らも古い相手から離れ、本人が佐久間隊へ合流するまで組頭のそばで待つ。
    rt.after(4, () => { if (live(F.mates) && F.sakumaU) this.retireG(F.mates, { x: F.sakumaU.pos.x - 3, z: F.sakumaU.pos.z + 2 }, 3, true); });
  },
  joined(rt) {
    const F = rt.flags;
    if (F.joined || !F.sakumaU?.alive || F.sakumaU.gone || near(F.sakumaU.pos, rt.player.u.pos) >= 9) return;
    F.joined = true;
    say(rt, '組頭', 'よし、わしの後ろにつけ。', 2.4);
    this.go(rt, 'hayashi');
    this.fight(F.sakuma, 12);
    this.fight(F.mates, 12);
    // 美作守は信長が自ら討つ。旗本を先に進め、近くの足軽へ手柄を渡さない。
    if (F.hayaBossU?.alive) this.moveG(F.nobuG, { x: F.hayaBossU.pos.x, z: F.hayaBossU.pos.z + 3 }, 7);
    // 11/15 K294：林勢が六割を割ったら三十六秒を待たずに信長を寄せ、人の多いうちに大旗を倒して崩す（待ちの輪は一本だけ）
    const fall = () => { if (F.hayaFallOn) return; F.hayaFallOn = true; this.hayashiFall(rt); };
    const watch = () => { if (F.hayaDown || F.ending || rt.over || F.hayaFallOn) return; if (aliveIn(F.haya) < (F.hayaN || 0) * 0.6) { fall(); return; } rt.after(1, watch); };
    rt.after(6, watch);
    rt.after(16, fall);   // 11/17 クラウドな：せっかち bot が 60秒「敵もいない」待ち（183秒）→ 22→16秒
  },
  // 7:20 林の大旗が揺れ、遠くで美作守が討たれて大旗が倒れる → 林勢が崩れる
  hayashiFall(rt) {
    const F = rt.flags;
    if (F.hayaDown) return;
    const B = F.hayaBossU, N = rt.G.lord ? rt.player.u : F.nobuU;
    // 到着前に遠くから討った事にせず、旗と知らせも実際の討ち取りまで待つ。
    // 11/16 iMac n-kwatch（K338）：信長の手が美作守へ寄れない時、この待ちが終わらず「林勢を押し返せ（36分の36）」のまま150秒以上進まなかった
    //   （iPhone 横の動画 155〜305秒）。待ちは25秒まで。過ぎたら信長の手が届いた事にして下の討ち取りへ進める
    F.hayaFallWaitT ??= rt.t;
    const waitedOut = rt.t - F.hayaFallWaitT > 25;
    if (B?.alive && !waitedOut && (!N?.alive || near(B.pos, N.pos) > 4.5)) {
      if (!rt.G.lord) this.moveG(F.nobuG, { x: B.pos.x, z: B.pos.z + 3 }, 7);   // K338：馬で駆けつける（歩みの5では林の段が二分を超えた）
      rt.after(0.5, () => { if (!F.ending && !rt.over) this.hayashiFall(rt); });
      return;
    }
    // 半平が先に斬り合う間を残し、その後で信長が突き伏せる。
    const H = F.hanbeiU;
    if (B?.alive && H?.alive && !H.gone && !F.hanbeiMetT && !waitedOut) {
      H.target = B; H.watch = null; H.moveTo = null; H.aiT = 0;
      this.fight(F.nobuG, 16);
      this.fight(F.hayaBoss, 16);
      if (near(H.pos, B.pos) <= 4.5) {
        F.hanbeiMetT = rt.t;
        say(rt, '黒田半平', '美作守殿、いざ勝負！', 2.4);
      }
      rt.after(0.5, () => { if (!F.ending && !rt.over) this.hayashiFall(rt); });
      return;
    }
    // 12/10 クラウドさ（docs/direction/inou.md 8章「黒田半平が左手を失い、美作守と二人で荒い息をつく間に信長が駆け込み、杉若が続く」・公記）：
    //   斬り合い3.5秒 → 半平が左手を落とされ二人とも離れて肩で息（u.fat）→ 2.5秒の間 → 信長の声・口中杉若が寄る → 突き伏せる。?k_hanbei=0 で前
    const HB = !/[?&]k_hanbei=0/.test(globalThis.location?.search || '');
    const metFor = F.hanbeiMetT ? rt.t - F.hanbeiMetT : 0;
    if (B?.alive && F.hanbeiMetT && metFor < (HB && !waitedOut ? 7 : 3)) {
      if (HB && metFor >= 3.5 && !F.hanbeiHurtT) {
        F.hanbeiHurtT = rt.t;
        say(rt, '黒田半平', 'ぐっ……左手を斬られた！', 2.4);
        for (const u of [H, B]) if (u?.alive && !u.gone) { u.target = null; u.atk = null; u.swing = null; u.moveTo = null; u.watch = null; u.fat = 1; u.aiT = 2.5; }
        rt.after(2.5, () => {
          if (F.ending || rt.over || !B?.alive) return;
          if (!rt.G.lord) say(rt, '織田信長', '半平、退け！　美作はわしが討つ！', 2.4);
          const S = F.nobuG?.units.find((u) => u.name === '口中杉若');
          if (S?.alive && !S.gone) { S.moveTo = { x: B.pos.x + 1.5, z: B.pos.z + 1.5 }; S.target = B; S.aiT = 0; }
        });
      } else if (F.hanbeiHurtT) {
        for (const u of [H, B]) if (u?.alive && !u.gone) { u.target = null; u.fat = Math.max(u.fat || 0, 0.9); }
      }
      rt.after(0.5, () => { if (!F.ending && !rt.over) this.hayashiFall(rt); });
      return;
    }
    F.hayaDown = true; F.flagFallT = rt.t;
    if (F.hayaFlag && B) F.hayaFlag.position.set(B.pos.x + 2, rt.world.heightAt(B.pos.x + 2, B.pos.z - 2), B.pos.z - 2);
    say(rt, '足軽', '林の大旗が揺れておる！', 2.4);
    if (B?.alive) { B.invuln = false; B.inouNoWord = true; B.heroDmg = 0; rt.army.kill(B, N); }
    F.flagFalling = rt.t;
    rt.army.play('toki', { x: 16, z: -6 }, 1.3);
    this.moveG(F.nobuG, { x: -66, z: 120 }, 5);
    rt.after(4.6, () => rt.banner('織田信長、林美作守を討ち取る', ''));
    rt.after(7, () => say(rt, '足軽', '林勢、崩れます！', 2.4));
    rt.after(7.5, () => {
      for (const g of F.haya) if (live(g)) {
        g.routing = true; g.noRout = false; g.order = 'retreat'; g.dest = { x: g.anchor.x, z: -150 }; g.fleeDir = { x: 0, z: -1 }; g.fleeSet = true; g.speed = 3.4; g.aggro = 0; g.focus = null; g.morale = 10;
        // 敗走の下知で矢と槍を止め、残っていた追撃の相手も外す。
        g.fire = false; g.onArrive = null;
        for (const u of g.units) { if (u.moraleFleeDir) { u.moraleFleeDir.x = g.fleeDir.x; u.moraleFleeDir.z = g.fleeDir.z; } u.noTarget = true; u.target = null; u.atk = null; u.swing = null; u.bind = null; u.watch = null; u.moveTo = null; }
      }
      for (const g of [...F.van, F.sakuma, F.mates]) if (live(g)) this.moveG(g, { x: g.anchor.x, z: 12 }, 2.6);
    });
    rt.after(18, () => { if (!F.ending) say(rt, '足軽', '勝ったぞ！', 2); });
    rt.after(16, () => this.shibata(rt));
  },
  // 8:10 別の方向から法螺 → 柴田勢の前進。柴田は騎馬で前、周りに旗持ち・近習
  shibata(rt) {
    const F = rt.flags;
    if (F.shibaOn) return;
    F.shibaOn = true;
    sfx('horagai', 0.9); rt.after(1.4, () => sfx('horagai', 0.8));
    rt.after(3, () => say(rt, '弥助', '……柴田だ。', 2.2));
    try { playMusic('climax'); } catch (e) { /* 音の無い時も続ける */ }
    this.go(rt, 'shibata');
    // 11/19 クラウド kaito2（battle_queue 1.8 最優先②「最初の3分で本物の合戦に居る」）：柴田勢は百十m 奥（霧の向こう）から歩き出し、
    //   法螺から三十秒余り本人の目に一人も映らなかった（170秒の写真＝本人と味方一人だけの空の野）。本人から九十m より遠い時だけ、
    //   霧の中のまま八十m 手前（z -80）へ置き直し、そこから寄せて来る列と旗が始めから見えるようにする。押し合いの時刻は変えない
    { const P = rt.player.u.pos; if (P.z + 80 > 90) { for (const g of F.shibaLines) if (live(g) && g.anchor.z < -80) { placeGroup(rt, g, g.anchor.x, -80 - (g.anchor.z < -111 ? 3 : 0)); for (const u of g.units) u.warpedOnce = true; } if (live(F.shibaG) && F.shibaG.anchor.z < -94) { placeGroup(rt, F.shibaG, F.shibaG.anchor.x, -94); for (const u of F.shibaG.units) u.warpedOnce = true; } } }
    //   待つ所も十二m 手前へ（z -36 は本人の列から五十余m＝霧で一本の薄い線にしか見えなかった。-24 なら四十m で旗と列が分かる）
    for (const g of F.shibaLines) this.moveG(g, { x: g.lineX, z: -24 }, 2.2);
    this.moveG(F.shibaG, { x: 6, z: -46 }, 2.2);
    for (const g of [...F.van, F.sakuma, F.mates]) if (live(g)) this.moveG(g, { x: g.anchor.x, z: 18 }, 2.6);
    // 11/18 クラウドし（K341③ 棒立ち）：柴田の寄せを待つ三十六秒、味方が同じ所で立ち尽くした（act bot 216秒に三組）。
    //   半ばで槍を揃えて三m 前へ出し、待つ間も列が動いて構える様にする（押し合いの時刻は変えない）
    rt.after(12, () => { if (F.ph === 'shibata' && !F.shibaPushT) for (const g of [...F.van, F.sakuma, F.mates]) if (live(g)) this.moveG(g, { x: g.anchor.x, z: 15 }, 1.6); });
    // 12/06 iMac K78（act bot 12/05 2054『行き先の印に着いても6秒なにも起きない』★★ 249秒）：法螺から押し合いまで三十六秒、本人は味方の列で待ち、
    //   二十m 内の敵 0 が六十秒続いた（柴田の列は二十五秒で z -24 に着いて立つ）。列が着いたら押す＝押し合いを三十六→二十四秒に（声も前へ・退く時刻は同じ）
    this.sayIf(rt, 'shibata', 15, '足軽', '権六だ！', 2);
    this.sayIf(rt, 'shibata', 22, '柴田勝家', '押せ！', 2);
    rt.after(24, () => {
      if (F.ph !== 'shibata') return;
      F.shibaPushT = rt.t;
      sfx('taiko', 1); rt.army.play('toki', { x: 0, z: -20 }, 1.5);
      for (const g of F.shibaLines) this.moveG(g, { x: g.lineX, z: 10 }, 2.8, 'attack');
      this.moveG(F.shibaG, { x: 6, z: -36 }, 2.4);
      for (const g of [...F.van, F.sakuma, F.mates]) this.fight(g, 14);
      // 11/17 K358（物差し3：中ほどの軍勢が薄い）：押し合いの間、本人の組の西の中ほどに、森可成の手と柴田の脇備が本物の組で斬り合う
      //   （大軍対大軍の塊を手前に見せる）。本物の兵が二百を超える時は出さない（携帯の重さ）。段の流れと勝ち負けには数えない
      // 置き直し（長の頼み）：塊は本人の組の前（柴田の来る北）の左右に二つずつ置き、本人の目の前で組み合う様にする
      let n = 0; for (const u of rt.army.units) if (u.alive) n++;
      const cap = (rt.def.realCap ?? 250) - 16;
      if (!F.k358Mid && !(typeof location !== 'undefined' && /[?&]k358mid=0/.test(location.search))) {
        F.k358Mid = true;
        const m = live(F.mates) ? F.mates.center() : rt.player.u.pos;
        // 12/11 kaito 30「柴田・林が大量に来るのに味方は大将ばかりで兵が少ない」：左右に加え、本人の組のすぐ前にも足軽の組（後詰）を並べる。?k1211_30=0 で前
        const K30 = !/[?&]k1211_30=0/.test(globalThis.location?.search || '');
        if (K30) for (const sx of [-6, 6]) {
          if (n + 12 > cap) break;
          const a = allyGroup(rt, { name: '信長方の足軽', anchor: { x: m.x + sx, z: m.z + 6 }, facing: Math.PI, width: 5, aggro: 14, seekRange: 30, speed: 2.8, formation: 'yari', morale: 85, dmgMult: 0.5, defMult: 1.3 },
            [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: N(10), o: { flagScale: 1 } }]);
          // 湧かせない（紙15）：本人の背の四十五m（後ろ・霧の内）から駆けて来て並ぶ
          placeGroup(rt, a, m.x + sx, Math.min(ZS - 6, m.z + 45));
          this.moveG(a, { x: m.x + sx, z: m.z + 4 }, 3.4, 'attack');
          F.groups.push(a); F.van.push(a);
          n += 11;
        }
        for (const sx of [-16, 16]) {
          if (n + 26 > cap) break;
          const a = allyGroup(rt, { name: sx < 0 ? '森可成の手' : '佐々の手', anchor: { x: m.x + sx, z: m.z - 2 }, facing: Math.PI, width: 6, aggro: 14, seekRange: 40, speed: 2.8, formation: 'yari', morale: 80, dmgMult: 0.5, defMult: 1.3 },
            [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: N(11) }]);
          const e = enemyGroup(rt, { faction: 'nobukatsu', name: '柴田の脇備', anchor: { x: m.x + sx, z: m.z - 24 }, facing: 0, fleeDir: { x: -1, z: -1 }, width: 6, aggro: 14, seekRange: 40, formation: 'yari', morale: 75, dmgMult: 0.45 },
            SHIBA_SET([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: N(11) }, { type: 'ashigaru', n: 1, o: { flagScale: 1 } }]));
          a.order = 'attack'; e.order = 'attack'; e.fire = true;
          F.groups.push(a, e);
          n += 27;
        }
      }
    });
    this.sayIf(rt, 'shibata', 56, '足軽', '下がるな！', 1.8);
    this.sayIf(rt, 'shibata', 66, '足軽', '左右とも押されておる！', 2.6);
    // 戦線が下がる（敵を倒しても列は押される）
    // 12/11 kaito 31「柴田勢の前進を止めろなのに織田勢が後方へ撤退し、自分一人が残る」：止めろの間、味方は線を下げず本人と前で斬り合う。下がる下知は ?k_sagaru=1 の時だけ
    for (const t of [52, 62, 72, 82]) rt.after(t, () => {
      if (F.ph !== 'shibata' || !/[?&]k_sagaru=1/.test(globalThis.location?.search || '')) return;
      for (const g of [...F.van, F.sakuma, F.mates]) if (live(g)) {
        // 斬り合い中も相手を外して五m 下がり、着いた所で槍を揃え直す。
        // 基準点だけを動かすと、攻撃中の兵は元の戦線に残ってしまう。
        const c = g.center();
        this.retireG(g, { x: c.x, z: Math.min(ZS - 6, c.z + 5) }, 2.4, true);
        g.onArrive = (q) => { q.path = null; this.fight(q, 14); };
      }
    });
    // 11:00 柴田本人が前線近くで味方の侍武者（山田治部左衛門）を討つ
    rt.after(38, () => this.yamada(rt));
    // 12/10 クラウドさ（docs/direction/inou.md 6章 6・8章「底の深さ」・公記「佐々孫介其外腕の立つ者討死」）：退く前に佐々孫介も討たれ、旗が倒れる
    rt.after(60, () => this.sasa(rt));
    // 11:40 味方が大きく下がる → 名塚砦まで退け
    // 12/11 kaito 17「自分は何もしていないのに任務が勝手に終わる」：止めろの段は、本人が柴田勢を二人討つまで退きの下知へ進めない（?k1211_17=0 で前の七十二秒）
    F.pkShiba0 = F.pk || 0;
    const K17 = !/[?&]k1211_17=0/.test(globalThis.location?.search || '');
    const toRetreat = () => { if (F.ph !== 'shibata') return; if (K17 && (F.pk || 0) - F.pkShiba0 < 2) { rt.after(3, toRetreat); return; } this.retreat(rt); };
    rt.after(72, toRetreat);
  },
  yamada(rt) {
    const F = rt.flags, P = rt.player.u.pos;
    if (F.yamadaT || F.ph !== 'shibata') return;
    F.yamadaT = rt.t;
    // 主人公から三十五m ほど横（戦線の上）
    const side = P.x < 12 ? 1 : -1, at = { x: Math.max(-XW + 6, Math.min(XW - 6, P.x + side * 32)), z: Math.min(ZS - 6, P.z - 8) };
    F.yamadaG = allyGroup(rt, { name: '山田治部左衛門', anchor: at, facing: Math.PI, width: 1, aggro: 0, speed: 3, noAI: true, noRout: true, order: 'hold', fixed: true },
      [{ type: 'samurai', n: 1, o: { name: '山田治部左衛門', keep: true, invuln: true, horse: false } }]);
    F.yamadaU = F.yamadaG.units[0];
    F.allAlly.push(F.yamadaG);
    this.bannerOf(rt, F.yamadaU);
    F.shibaG.speed = 4.2; F.shibaGo = { x: at.x, z: at.z - 3 };
  },
  // 12/10 クラウドさ：名のある味方の背の旗（山田・佐々）。本人に付いて歩き、討たれた所で根元から倒れ、三十秒で片付く。?k_hatafall=0 で前
  bannerOf(rt, u) {
    const F = rt.flags;
    if (!u || /[?&]k_hatafall=0/.test(globalThis.location?.search || '')) return;
    const f = nobori(rt.world, u.pos.x + 1.2, u.pos.z + 1, 'oda', 6); rt.scene.add(f);
    (F.fallBanners || (F.fallBanners = [])).push({ f, u, t0: 0 });
  },
  fallBannersTick(rt) {
    const F = rt.flags;
    if (!F.fallBanners) return;
    for (const o of F.fallBanners) {
      if (!o.f.visible) continue;
      if (!o.t0) {
        if (o.u.gone) { o.f.visible = false; continue; }
        if (o.u.alive) { const x = o.u.pos.x + 1.2, z = o.u.pos.z + 1; o.f.position.set(x, rt.world.heightAt(x, z), z); continue; }
        o.t0 = rt.t; o.f.rotation.y = Math.random() * 6.28;
      }
      const k = Math.min(1, (rt.t - o.t0) / 1.6);
      o.f.rotation.x = k * k * 1.45;
      if (rt.t - o.t0 > 30) o.f.visible = false;
    }
  },
  // 佐々孫介：本人の組の脇で柴田勢と斬り合い、本物の一撃で討たれる（筋書きは討つ頼みだけ。倒すのは近くの柴田の兵）
  sasa(rt) {
    const F = rt.flags, P = rt.player.u.pos;
    if (F.sasaT || F.ph !== 'shibata' || /[?&]k_hatafall=0/.test(globalThis.location?.search || '')) return;
    F.sasaT = rt.t;
    const side = P.x < 12 ? 1 : -1, at = { x: Math.max(-XW + 6, Math.min(XW - 6, P.x + side * 14)), z: Math.max(ZN + 6, P.z - 4) };
    F.sasaG = allyGroup(rt, { name: '佐々孫介', anchor: at, facing: Math.PI, width: 2, aggro: 12, seekRange: 24, speed: 3, noRout: true, order: 'attack', formation: 'line' },
      [{ type: 'samurai', n: 1, o: { name: '佐々孫介', keep: true, horse: false } }, { type: 'ashigaru', n: 2 }]);
    F.sasaU = F.sasaG.units[0];
    F.allAlly.push(F.sasaG); F.groups.push(F.sasaG);
    this.bannerOf(rt, F.sasaU);
    rt.after(6, () => {
      const U = F.sasaU;
      if (!U?.alive || U.gone || rt.over) return;
      U.invuln = false; U.mustLive = false; rt.army.kill(U, null);
    });
  },
  // 退く（後ろから柴田勢）
  retreat(rt) {
    const F = rt.flags;
    if (F.retreatT) return;
    F.retreatT = rt.t;
    F.shibaGo = null;
    say(rt, '組頭', '名塚の砦まで退け！', 2.6);
    this.go(rt, 'retreat');
    // 12/11 kaito 33「砦へ引けで引くと味方が逆へ走る」：味方は本人と同じ名塚の砦の門の前へ、門の前に横一列で退く（前は東の奥へ散っていた）。?k1211_34=0 で前
    if (K34) [...F.van, F.sakuma, F.mates].filter(live).forEach((g, i, a) => this.retireG(g, this.fortSlot(i, a.length), 3.2, true));
    else for (const g of [...F.van, F.sakuma, F.mates]) if (live(g)) this.retireG(g, { x: Math.max(20, Math.min(56, g.anchor.x + 20)), z: 116 + Math.random() * 8 }, 3.2, true);
    // 11/18 見回り（稲生の倒れ 6回中2回・退く段で柴田勢に囲まれて）：柴田勢は押し合いの後に列を組み直してから追う（寄せを八秒遅らせる）
    for (const g of F.shibaLines) if (live(g)) this.retireG(g, g.center(), g.speed, true);
    rt.after(8, () => {
      if (F.ph !== 'retreat') return;
      // 11/18 ヌ五：追う柴田勢の傷を二割五分減らす（退く段で囲まれて倒れる三回に一回を和らげる）
      for (const g of F.shibaLines) if (live(g)) g.dmgMult = Math.min(g.dmgMult || 1, 0.75);
      for (const g of F.shibaLines) if (live(g)) { g.inouRetiring = false; g.retreatOnly = false; g.peaceful = false; this.moveG(g, { x: g.lineX, z: 70 }, 2.2, 'attack'); }
    });
    this.moveG(F.shibaG, { x: 6, z: 30 }, 2.2);
    this.sayIf(rt, 'retreat', 8, '弥助', '走れ！　振り向くな！', 2.2);
  },
  // 名塚の門の前の持ち場（i 番目／n 組）：門の前八m に、北を向いて横に並ぶ
  fortSlot(i, n) {
    const w = 7, x0 = NAZUKA_PT.x - (n - 1) * w / 2 - 4;
    return { x: Math.max(-XW + 6, Math.min(XW - 6, x0 + i * w)), z: NAZUKA_PT.z - 8 };
  },
  // 12:20 信長本人が前線近くへ。旗本が合流し、逃げていた兵が止まり、旗が立つ → 全軍が向き直る
  rally(rt) {
    const F = rt.flags, P = rt.player.u.pos;
    if (F.rallyT) return;
    F.rallyT = rt.t;
    this.go(rt, 'rally');
    // 向き直る間は追撃を止める。持ち場だけ替えると、古い相手と到着時の攻撃が残る。
    for (const g of F.shibaLines) if (live(g)) {
      this.retireG(g, g.center(), g.speed, true);
      g.inouRetiring = false; // 退場ではなく足止め。遠い翼も戦場から消さない。
    }
    const at = { x: Math.max(-XW + 6, P.x - 22), z: Math.min(ZS - 6, P.z + 6) };
    if (live(F.nobuG)) {
      // 西の奥から今いる場所を出発する。遠くても旗本ごと移し替えない。
      this.moveG(F.nobuG, at, 5);
      sfx('gallop', 0.9);
    }
    // 別の隊が合流する（新しい組が西から来て並ぶ）
    F.mori = allyGroup(rt, { name: '森可成の手', fullStrength: true, anchor: { x: -40, z: 128 }, facing: Math.PI, width: 6, aggro: 0, speed: 3.6, noAI: true, noRout: true, order: 'hold', formation: 'line', dmgMult: 0.6, defMult: 1.2, fixed: true },
      [{ type: 'ashigaru', n: N(9), o: { flagScale: 1 } }, { type: 'samurai', n: 2 }]);
    F.allAlly.push(F.mori);
    this.moveG(F.mori, { x: 4, z: 112 }, 3.6);
    // 旗本が遅れても、遠い信長の号令だけで反撃を始めない。
    const turn = () => {
      if (rt.over || F.ending || F.ph !== 'rally') return;
      const lord = rt.G.lord ? rt.player.u : F.nobuU;
      // 11/18 ユ三（稲生 中学生の bot 448秒 向き直れの札のまま30秒止まった）：旗本が四十秒来なくても、物語は進める
      if ((!lord?.alive || lord.gone || near(lord.pos, rt.player.u.pos) > 30) && rt.t - F.rallyT < 40) {
        rt.after(0.5, turn);
        return;
      }
      // 12/10 クラウドわ：造酒丞と森が土田の大原を突き伏せている間（多くて十四秒）は、大音声を待つ（公記の順：大原→柴田の押し返し→大音声）
      if (F.oharaBusy && rt.t - F.rallyT < 90) { rt.after(0.5, turn); return; }
      if (!F.tonoSaid) { F.tonoSaid = true; say(rt, '足軽', '殿だ！', 1.8); }
      // 12/10 クラウドさ（docs/direction/inou.md 6章 8・8章「大音声の一瞬」・公記「信長大音声を上て御怒りなされ候を見申し、さすがに御内の者共に候間、御威光に恐れ立とゞまり終に逃崩れ候」）：
      //   音を一度沈めて信長の一声だけを聞かせる。怒鳴りは短く、敵の名でなく柴田の兵へ向ける（言葉は公記に無く創作）。
      //   柴田の列は主家の怒りに足が止まり、前の列から順にたじろいで下がる（一斉でなく）。鬨と「返せ」はその後。?k_onjo=0 で前
      if (/[?&]k_onjo=0/.test(globalThis.location?.search || '')) {
        say(rt, rt.G.lord ? '自分' : '織田信長', '者ども、向き直れ！　押し返せ！', 3.2);
        sfx('taiko', 1); rt.army.play('toki', (lord && lord.pos) || rt.player.u.pos, 1.6);
        rt.after(6, () => { if (!rt.over && !F.ending && F.ph === 'rally') this.push(rt); });
        return;
      }
      F.onjoT = rt.t;
      rt.after(1.2, () => {
        if (rt.over || F.ending || F.ph !== 'rally') return;
        try { stillMoment(3.2); } catch (e) { /* 音の無い時も続ける */ }
        say(rt, rt.G.lord ? '自分' : '織田信長', 'うぬら、主に槍を向けるか！', 2.8);
        const L = (lord && lord.pos) || rt.player.u.pos;
        // 前（主に近い列）から順に、足が止まり半歩ずつ退く
        const lines = F.shibaLines.filter(live).sort((a, b) => near(a.center(), L) - near(b.center(), L));
        lines.forEach((g, i) => rt.after(0.9 + i * 0.6, () => {
          if (!live(g) || F.ph !== 'rally') return;
          const c = g.center(), d = Math.max(1, near(c, L)), back = 4 + i * 0.5;
          this.retireG(g, { x: Math.max(-XW + 4, Math.min(XW - 4, c.x + (c.x - L.x) / d * back)), z: Math.max(ZN + 4, Math.min(ZS - 4, c.z + (c.z - L.z) / d * back)) }, 1.4, true);
          g.inouRetiring = false;   // 退場でなく、たじろぎ。遠い翼も消さない
        }));
      });
      rt.after(4.6, () => {
        if (rt.over || F.ending || F.ph !== 'rally') return;
        say(rt, '組頭', '向き直れ！　槍を揃えよ！', 1.8);
        sfx('taiko', 1); rt.army.play('toki', (lord && lord.pos) || rt.player.u.pos, 1.6);
      });
      rt.after(7, () => { if (!rt.over && !F.ending && F.ph === 'rally') this.push(rt); });
    };
    rt.after(6, turn);
  },
  // 12:50 柴田勢を押し返せ：左右の味方が一斉に前進、主人公もその中
  push(rt) {
    const F = rt.flags;
    if (F.pushT) return;
    F.pushT = rt.t;
    this.go(rt, 'push');
    say(rt, '組頭', '押し返せ！　皆で出るぞ！', 2.2);
    for (const g of [...F.van, F.sakuma, F.mates, F.mori]) if (live(g)) { g.dmgMult = 0.75; this.moveG(g, { x: g.anchor.x, z: 70 }, 3, 'attack'); }
    // 12/11 kaito 32「母衣衆がいるのに何もしない（本来強い）」：押し返しでは信長の旗本（母衣を負う騎馬・侍）も柴田勢へ斬り込む（前は後ろで立つだけ）。?k1211_32=0 で前
    if (live(F.nobuG)) { if (/[?&]k1211_32=0/.test(globalThis.location?.search || '')) this.moveG(F.nobuG, { x: F.nobuG.center().x + 4, z: 96 }, 2.6); else { this.moveG(F.nobuG, { x: F.nobuG.center().x + 6, z: 70 }, 4.2, 'attack'); F.nobuG.seekRange = 34; } }
    // 12/10 クラウドさ（大音声・公記「終に逃崩れ」）：主の声に一番近かった列が先に背を向けて逃げる。残りの列は押し合ってから崩れる（shibaBack）
    if (F.onjoT) {
      const P = rt.player.u.pos, alive = F.shibaLines.filter(live);
      if (alive.length > 2) {
        const g = alive.reduce((a, b) => (near(a.center(), P) <= near(b.center(), P) ? a : b));
        F.shibaLines = F.shibaLines.filter((q) => q !== g);
        this.retireG(g, { x: -60 + Math.random() * 20, z: -130 }, 3.4, true);
      }
    }
    for (const g of F.shibaLines) if (live(g)) { this.fight(g, 14); g.dmgMult = 0.3; g.morale = 50; }
    F.shibaN2 = aliveIn(F.shibaLines);
    rt.after(36, () => this.shibaBack(rt));
  },
  // 13:30 柴田勢が崩れ始め、柴田が手負うて退く（旗を守り、殿を置き、整って退く）
  shibaBack(rt) {
    const F = rt.flags;
    if (F.shibaBackT || F.ph !== 'push') return;
    F.shibaBackT = rt.t;
    say(rt, '近習', '権六様！', 1.8);
    if (F.shibaU) F.shibaU.hp = Math.min(F.shibaU.hp, F.shibaU.maxHp * 0.5);
    rt.after(2, () => say(rt, '柴田勝家', '旗を守って退け！　追手を防げ！', 2.8));
    rt.after(3, () => {
      const rear = F.shibaLines.filter(live);
      rear.forEach((g, i) => {
        if (i === 0) { g.order = 'hold'; g.aggro = 10; g.dmgMult = 0.3; rt.after(16, () => this.retireG(g, { x: -60, z: -130 }, 2.6)); return; }   // 殿
        this.retireG(g, { x: -40 + i * 8, z: -130 }, 2.4);
      });
      this.retireG(F.shibaG, { x: -30, z: -120 }, 2);
    });
    rt.after(16, () => this.stopChase(rt));
  },
  // 14:10 追撃停止。BGM が落ちる
  stopChase(rt) {
    const F = rt.flags;
    if (F.stopT) return;
    F.stopT = rt.t;
    say(rt, '組頭', '追うな！　ここまでじゃ。', 2.6);
    try { stopMusic(5); } catch (e) { /* 音の無い時も続ける */ }
    for (const g of [...F.van, F.sakuma, F.mates, F.mori, F.nobuG]) if (live(g)) {
      // 前進の到着命令を残すと、追撃停止後も古い攻撃の下知が残り、持ち場を整えられない。
      // 相手を消すだけでは次の判断で加勢し直す。余韻の間は敵探しも止める。
      g.noAI = true; g.peaceful = true; g.retreatOnly = true; g.arriveNoncombat = true;
      g.order = 'hold'; g.aggro = 0; g.fire = false; g.anchor = { ...g.center() };
      g.onArrive = null; g.dest = null; g.path = null; g.focus = null;
      for (const u of g.units) { u.noTarget = true; u.target = null; u.atk = null; u.swing = null; u.bind = null; u.watch = null; u.moveTo = null; }
    }
    // 戦の跡を歩く本人だけを置き去りにしない。声を掛ける仲間と組頭が実際に歩いて集まる。
    const P = rt.player.u.pos;
    for (const [g, dx] of [[F.mates, -4], [F.sakuma, 4]]) if (live(g)) {
      this.retireG(g, { x: Math.max(-XW + 6, Math.min(XW - 6, P.x + dx)), z: Math.max(ZN + 6, Math.min(ZS - 6, P.z + 4)) }, 3.4);
    }
    // 退く旗本も攻撃を止める。到着時に古い攻撃命令へ戻さない。
    for (const g of F.shiba) if (live(g)) {
      g.aggro = 0; g.focus = null; g.fire = false;
      g.onArrive = (q) => { q.order = 'hold'; q.path = null; q.aggro = 0; };
      for (const u of g.units) { u.noTarget = true; u.target = null; u.atk = null; u.swing = null; u.bind = null; u.watch = null; u.moveTo = null; }
    }
    F.ending = true;
    // 追撃停止は余韻の始まり。戦の跡を歩き、仲間の消息を確かめるまでは任務を済ませない。
    F.afterStart = { x: P.x, z: P.z };
    F.afterTarget = { pos: { x: P.x > 0 ? P.x - 10 : P.x + 10, z: P.z }, label: '稲生原' };
    rt.player.u.invuln = true;
    // 共通の時間切れで、歩いていない本人の任務を勝手に済ませない。
    rt._closing = null;
    this.go(rt, 'after');
    // 新六が生きていれば座り込んでいる
    if (F.shinrokuU?.alive && live(F.shinG)) this.retireG(F.shinG, { x: F.shinrokuU.pos.x, z: F.shinrokuU.pos.z }, 1);
    rt.after(10, () => { if (!rt.over && F.ph === 'after' && F.shinrokuU?.alive && !F.shinrokuU.gone && !F.shinMet) say(rt, '弥助', '新六がおる……生きておったか。', 2.6); });
    rt.after(20, () => this.coda(rt));
  },
  // 14:50 遠くに退く柴田。主人公は黙って見る → 15:00 暗転と結果
  coda(rt) {
    const F = rt.flags;
    // 新六に会えたら、歩いた道のりが短くても締めへ進む（新六が本人のすぐ近くに座り込んだ回）。
    // 11/23 K637（最初の30分）：新六に会えた後も追撃停止から四十秒を待たせていた（ピンに着いて六〜十二秒なにも起きない）。会えたら台詞の後すぐ締めへ
    if (F.codaT || F.ph !== 'after' || !F.afterStart || (F.shinMet && F.shinMetT >= F.stopT ? rt.t - F.shinMetT < 3 : rt.t - F.stopT < 40) || near(rt.player.u.pos, F.afterStart) < 6 && !F.shinMet) return;
    F.codaT = rt.t;
    // 柴田は退いた先から戻らず、同じ街道の奥へ去る。
    if (live(F.shibaG)) { this.retireG(F.shibaG, { x: -50, z: -140 }, 1.4); }
    F.lead = F.sakumaU?.alive ? F.sakumaU : F.lead;
    say(rt, '弥助', '柴田権六……あれで負けたのか。', 3);
    rt.after(3.6, () => say(rt, '源太', '恐ろしい男だ。', 2.4));
    rt.after(8, () => say(rt, '組頭', 'よく生きて戻ったな。', 2.6));
    // 12/10 JPjoy（docs/direction/inou.md 6章 12・13・8章 終わりの締め）：その日のうちに清洲へ・翌日の首実検・林美作は殿の御手討ち・母のとりなし（声だけ・?k_kubi=0 で前）
    const kubi = !/[?&]k_kubi=0/.test(globalThis.location?.search || '');
    if (kubi) {
      rt.after(11, () => say(rt, '組頭', '清洲へ戻るぞ。明日は首実検じゃ。', 3.4));
      rt.after(15, () => say(rt, '弥助', '美作守を討ったのは殿だそうな。', 2.8));
      rt.after(18.4, () => say(rt, '組頭', '殿の母上が頼めば、信勝様や柴田殿も許されるかのう。', 3.4));
    }
    rt.after(kubi ? 22.5 : 11, () => {
      const kills = rt.stats?.kills || 0, kept = F.lineT > 0 ? F.inLine / F.lineT : 1;
      // 戦功：撃破（共通の数）・味方救援・隊列維持・生還。札は出さない（結果の画面だけ）
      rt.award((t) => t.side.push('稲生の初陣から生きて戻った'), '');
      if (F.helped) rt.award((t) => { t.c.rescue = (t.c.rescue || 0) + 1; }, '');
      F.result = { kills, help: F.helped ? 1 : 0, line: kept > 0.6 ? '良' : kept > 0.35 ? '可' : '乱れ', alive: true };
      if (kept > 0.6) rt.award((t) => t.side.push('隊列を崩さずについて行った'), '');
      // 同じ隊の者のその後（戦間で使う）
      F.squad = COMRADES.map((name) => {
        const u = name === '新六' ? F.shinrokuU : F.mates.units.find((v) => v.name === name);
        // 遠くへ離脱すると alive は外れる。命を残して退場した新六を討死にしない。
        const survived = u?.hp > 0 && (u.alive || u.gone);
        return [name, !survived ? '討死' : name === '新六' && F.shinHurtT ? '負傷' : '生存'];
      });
      F.squad.push(['隊長', F.capU?.alive && F.capU.hp > 0 ? '生存' : '討死']);
      // 戦の跡を歩く任務も締める。共通の待機は予備なので、余韻が済んだ今は解除する。
      rt.objDone('main');
      rt.tracker.main = true;
      rt._closing = null;
      rt._closingDone = true;
      rt.finish({ scriptedEnd: true }, 4);
    });
  },

  onKill(rt, v, k) {
    const F = rt.flags;
    if (k?.isPlayer && v.team !== rt.player.u.team) {
      F.pk = (F.pk || 0) + 1;
      // 2:40 初めて敵を倒す：祝わない。隊長「前を見ろ！」
      if (F.pk === 1 && !F.capDead) rt.after(0.6, () => say(rt, '隊長', '前を見ろ！', 1.8));
    }
  },

  // 11/13 全32戦を天王寺の水準に（クラウドC）：林勢・柴田勢の二線と予備。本人の前46m に横に並んで待ち、前の斬り合いが薄くなったら一組ずつ出る。
  //   林の段の備は林勢（F.haya）に、柴田の段の備は柴田勢（F.shibaLines・F.shiba）に入れ、崩れ・退き・追撃停止の下知をそのまま受ける。
  layers(rt) {
    const F = rt.flags, S = F._dr;
    // 12/01 K738 stall_kick 係 Mac（稲生 alloc_prof の上位 update・30コマ 437KB）：毎コマの使い捨て（配列の写し・下知の札の作り直し）を減らす。同じ順・同じ値
    if (S && S.E.some(inouGone)) S.E = S.E.filter(inouKeep);   // 崩れた備を持ち場へ戻さない
    const haya = (F.ph === 'hayashi' || F.ph === 'van') && !F.hayaDown, shiba = F.ph === 'shibata' && !!F.shibaPushT || F.ph === 'push' && !F.shibaBackT;
    if (shiba && S && !F.shibaResN) { F.shibaResN = true; S.nE = 0; }
    // 名塚へ退く段：追うのは柴田の本隊だけ。二陣は北へ引いて並び直す（本人が退く道を新手で塞がない）
    if ((F.ph === 'retreat' || F.ph === 'rally') && !F.resBackT) {
      F.resBackT = rt.t;
      if (S) S.E.length = 0;
      for (const g of F.resG || []) if (live(g) && !g.routing) { g.stay = false; g.aggro = 4; g.seekRange = 6; this.moveG(g, { x: Math.max(-XW + 8, Math.min(XW - 8, g.center().x)), z: -110 }, 2.6); }   // 背を向けて黙る（peaceful）のではなく、槍を向けたまま退く（そばの本人を素通りしない）
    }   // 新手の組数（reserveLimit）は林の段と柴田の段で別に数える
    // 11/14 K078：前の列（筋書きの備）の一番前の z。敵の二陣はその後ろ（北）にだけ並べる
    const front = F._lyFront || (F._lyFront = []); front.length = 0;
    for (const g of (haya ? F.haya : shiba ? F.shibaLines : NONE)) if (live(g) && !g.isReserve && g !== F.hayaBoss) front.push(g);
    let fz = -Infinity; for (const g of front) fz = Math.max(fz, g.center().z);
    // 11/14 K078「柴田が崩れたら林が助ける」：前の組が四割五分を割ったら、待つ二陣の一番近い一組がその組の所へ出て穴を埋める（備が備を助ける）
    // 11/14 iMac二十七（K078 の測り）：味方も同じ。柴田勢に押されて前衛の組が崩れたら、後ろの味方の二陣が出る（柴田の段で前衛が16→0人になる間、味方の二陣は一度も出なかった）
    const ownFront = F._lyOwn || (F._lyOwn = []); ownFront.length = 0;
    if (haya || shiba) { for (const g of F.van) if (live(g) && !g.isReserve) ownFront.push(g); if (live(F.sakuma) && !F.sakuma.isReserve) ownFront.push(F.sakuma); if (live(F.mates) && !F.mates.isReserve) ownFront.push(F.mates); }
    if (S) { this.helpFrom(rt, front, S.E, -1); this.helpFrom(rt, ownFront, S.A || NONE, 1); }
    // 助けに出た組は、崩れた組の今の所へ向かう（押し出した組の古い場所へ着いて四十m 後ろで止まっていた。柴田の段 483秒→540秒）
    if (F.helps && (haya || shiba)) for (const [g, r, side] of F.helps) {   // 名塚へ退く段は二陣を北へ引かせる下知（resBackT）を上書きしない
      if (!live(r) || r.order !== 'move' || !live(g)) continue;
      const c = g.center(), d = r.dest;
      if (d && Math.hypot(d.x - c.x, d.z - c.z - side * 3) > 6) { d.x = c.x; d.z = c.z + side * 3; r.anchor = { ...d }; r.path = null; }
    }
    F._lyHaya = haya; F._lyShiba = shiba; F._lyFz = fz;
    const O = F._lyOpts?._rt === rt ? F._lyOpts : (F._lyOpts = this.reserveOpts(rt));
    O.enemy.limit = shiba ? 9 : 5; O.ally = F.ph === 'van' ? null : O.allyMk;   // 前衛へ合流する間は味方の二陣を作らない（出ると林勢へ先に駆けた）
    depthReserve(rt, O);
  },

  // 12/01 K738：depthReserve へ渡す札は戦ごとに一度だけ作り、段の値（haya・shiba・fz）は F._ly* から読む（毎コマ作り直していた）
  reserveOpts(rt) {
    const F = rt.flags;
    const O = { active: () => (F._lyHaya || F._lyShiba) && !F.ending && !rt.over, cap: rt.def.cap || 220,
      // 11/14 K078：二陣の向きはいつも北（信勝方）。一番近い敵へ向けると、退く物見が本人の後ろにいる間に林勢の二陣が味方の後ろ（z 96〜118）に湧いて囲んでいた
      dir: () => NORTH,
      bound: (p) => { const m = (v, lo, hi) => Math.max(lo, Math.min(hi, v > hi ? 2 * hi - v : v < lo ? 2 * lo - v : v)); const me = rt.player.u.pos;
        // 敵の二陣（本人より北）は前の列の十二m 後ろより前へ出さない。味方の二陣（本人より南）はそのまま
        const fz = F._lyFz, z = p.z < me.z && fz > -Infinity ? Math.min(p.z, fz - 12) : p.z;
        return { x: m(p.x, -XW + 10, XW - 10), z: m(z, ZN + 8, ZS - 8) }; },   // 縁を越える備は縁で折り返す（同じ一点に重ねない）
      wait: () => F.ph === 'van',   // 前衛へ合流する間は、林勢の後ろに二陣が並んで待つだけ（押し合いが始まってから出る）
      noStall: true,   // 段は時で進む（隊長の討死・美作守の最期）。新手が任務を止めないので止めない
      // 11/14 クラウドさ：上限まで作ると残りの一組も出し切り、200秒で30〜60mの敵が5人（30m内に63人が張り付く）だった。
      //   柴田の段は九組まで作り、作り切った後も二組は46mに立たせて二線を残す（本人が24m内へ踏み込めば共通の手でその場で戦う）
      canRelease: () => { const D = F._dr, shiba = F._lyShiba; return !(D && D.nE >= (shiba ? 9 : 5) && D.E.length <= (shiba ? 2 : 1)); },
      // 一組22人（携帯12人）×7＝共通の新手（28人×reserveLimit 5）と同じほどの厚み
      enemy: { limit: 5, make:   // 11/14 K078：林の段は五組まで（七組では 230 秒で味方31対敵138になり、味方の列が消えて陣形対陣形でなくなった。史料も味方二十〜三十・敵三十〜四十）
       (r, at) => {
        const haya = F._lyHaya, n = TOUCH ? 12 : 22, x = at.x;
        const o = { faction: 'nobukatsu', name: haya ? '林勢の二陣' : '柴田勢の二陣', anchor: at, facing: 0, fleeDir: { x: 0, z: -1 }, width: 6, noRout: true, formation: 'line', morale: haya ? 80 : 100, dmgMult: haya ? 0.4 : 0.5, defMult: haya ? 1 : 1.2, order: 'hold', aggro: 3, seekRange: 5, speed: 2.8, fixed: true };
        const g = haya ? enemyGroup(r, o, HAYA([{ type: 'ashigaru', n: n - 3, o: { flagScale: 1 } }, { type: 'bow', n: 2 }, { type: 'samurai', n: 1 }]))
          : enemyGroup(r, o, SHIBA_SET([{ type: 'ashigaru', n: n - 3 }, { type: 'bow', n: 2 }, { type: 'samurai', n: 1 }]));
        if (!g) return g;
        const k = aliveIn([g]); g.lineX = x; F.groups.push(g); (F.resG ||= []).push(g);
        if (haya) { F.haya.push(g); F.hayaN = (F.hayaN || 0) + k; }
        else { F.shibaLines.push(g); F.shiba.push(g); F.shibaN = (F.shibaN || 0) + k; if (F.shibaN2) F.shibaN2 += k; }
        return g;
      } },
      // 11/14 K078：味方にも二陣（本人の後ろ28m）。前衛が薄くなると前へ出る。前衛（F.van）に入れ、退け・押し返せ・追うなの下知をそのまま受ける
      allyDist: 24,
      allyMk: { limit: 3, make: (r, at) => {
        const g = allyGroup(r, { name: '味方の足軽', fullStrength: true, anchor: at, facing: Math.PI, width: 6, aggro: 3, seekRange: 5, speed: 2.8, noRout: true, order: 'hold', formation: 'line', dmgMult: 0.5, defMult: 1.15, fixed: true },
          [{ type: 'ashigaru', n: TOUCH ? 8 : 13, o: { flagScale: 1 } }, { type: 'samurai', n: 1 }]);
        if (!g) return g;
        const k = aliveIn([g]); F.van.push(g); F.allAlly.push(g); F.allAllyN = (F.allAllyN || 0) + k;
        return g;
      } } };
    O.ally = null; O._rt = rt; return O;
  },

  // 崩れかけた前の組へ、待つ二陣の一番近い一組を出す（もとは layers の中。配列の写しと forEach の使い捨てを除いた・同じ順）
  helpFrom(rt, list, pool, side) {
    const F = rt.flags;
    for (const g of list) {
      if (g.inouHelped || !g.n0 || aliveIn1(g) >= g.n0 * 0.45 || !pool.length) continue;
      const c = g.center(); let bi = -1, bd = 1e9;
      for (let i = 0; i < pool.length; i++) { const q = pool[i].center(), d = Math.hypot(q.x - c.x, q.z - c.z); if (d < bd) { bd = d; bi = i; } }
      if (bi < 0) continue;
      const r = pool.splice(bi, 1)[0]; g.inouHelped = true; g.inouHelper = r; r.stay = false; r.fire = true; r.seekRange = 40;
      this.moveG(r, { x: c.x, z: c.z + side * 3 }, 3, 'attack');
      (F.helps ||= []).push([g, r, side]);
    }
  },

  update(rt, dt) {
    const F = rt.flags, P = rt.player.u;
    // 11/30 stall_kick 係 Mac（K659）：携帯だけ、本物の兵が 250 を越える間は本人とカメラから遠く待つ名の無い兵から外す（森部・小谷と同じ共通の手・パソコンは動かない）
    tedoMemCap(rt, dt, 250);
    tickZenmon(rt, dt);
    tickOhara(rt, dt);
    tickHashimoto(rt, dt);
    // K78 始めの物見の斬り合い：七十秒か手ほどきが済めば、林方の物見は北へ退き、信長方の物見はその場で構える
    if (F.skirm && !F.skirmEnd && (rt.t > 70 || F.ph !== 'march')) {
      F.skirmEnd = true;
      const [e, a] = F.skirm;
      if (e && e.units) { e.routed = true; e.order = 'flee'; e.dest = null; e.focus = null; for (const q of e.units) if (q.alive) { q.target = null; q.atk = null; q.swing = null; q.bind = null; q.keepReal = false; } }
      if (a && a.units) { a.order = 'hold'; a.anchor = a.anchor || { x: -3, z: 86 }; for (const q of a.units) q.keepReal = false; }
    }
    // 11/30 stall_kick 係 iMac（K659）：上の手の後も peak.mjs 300 --mobile で 220〜225秒に 260〜264（山 265）。越えていたのは attack の『信長方の備 N 一・二』（布陣の表の味方・各十二人）で、
    //   共通の手は斬り合う組を外さない。携帯だけ、まだ越える時は、本人とカメラの五十五m 外にいるこの備の名の無い兵を、遠い組から四人まで外す（名のある将・旗・組頭は残す）
    if (TOUCH && ((F._inCapT = (F._inCapT || 0) - dt) <= 0)) {
      F._inCapT = 1;
      let over = -242; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') over++;
      const me = P?.pos, cam = rt.camera?.position;
      if (over > 0 && me) {
        const far = (q) => Math.hypot(q.x - me.x, q.z - me.z) > 55 && (!cam || Math.hypot(q.x - cam.x, q.z - cam.z) > 55);
        const gs = [];
        for (const g of rt.army.groups) {
          if (g.team !== 0 || g.isPlayerSquad || !g.units || !String(g.name || '').startsWith('信長方の備')) continue;
          const us = g.units.filter((u) => u.alive && !u.gone);
          if (us.length <= 4 || !us.every((u) => far(u.pos))) continue;
          const c = g.center ? g.center() : us[0].pos;
          gs.push({ us, d: Math.hypot(c.x - me.x, c.z - me.z) });
        }
        gs.sort((a, b) => b.d - a.d);
        for (const { us } of gs) {
          if (over <= 0) break;
          const cut = us.filter((u) => !(u.name || u.isPlayer || u.isSub || u.invuln || u.mustLive || u.stdHeld || u.isStandard || u.keep || u.type === 'busho' || u.leader || u.isLeader)).reverse();
          for (let k = 0; k < cut.length && over > 0 && us.length - k > 4; k++) {
            const u = cut[k], L = u.look || {}, lo = {}; if (L.flag != null) lo.flag = L.flag; if (L.armor != null) lo.armor = L.armor; if (L.mon != null && L.mon !== 'none') lo.mon = L.mon;
            try { rt.army.despawn(u); over--; const g = u.group; if (g) { const B = g._inBank || (g._inBank = { n: 0, type: u.type === 'gun' || u.type === 'bow' ? u.type : 'ashigaru', o: lo }); B.n++; } } catch (e) { /* そのまま */ }
          }
        }
      }
      // 12/06 iMac K78（kaito「兵がまばら（稲生が特に）」）：上で外した兵は戻らず、本人が寄った後も備は四人のままだった（天王寺と同じ数えで十秒 4人の備が十四）。
      //   外した兵を組に覚え、本人かカメラの四十五m 内へ来た備には、上限（242）の内で覚えた数を戻す（見える所には湧かせない＝queueSpawn の guardSpawn）。
      //   入り切らない分は、この手が遠い備から外して空けた次の一秒に戻る。?k78bank=0 で前
      if (!/[?&]k78bank=0/.test(globalThis.location?.search || '') && me) {
        let room = -over;
        for (const g of rt.army.groups) {
          const B = g._inBank; if (!B || !B.n || room < 2) continue;
          const us = g.units.filter((u) => u.alive && !u.gone); if (!us.length) { g._inBank = null; continue; }
          if (!us.some((u) => Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 45 || (cam && Math.hypot(u.pos.x - cam.x, u.pos.z - cam.z) < 45))) continue;
          const n = Math.min(B.n, room, 9 - us.length);   // 備は九人まで（味方が厚すぎて林勢を先に削り切らないよう、元の十二人へは戻さない）
          if (n < 1) continue;
          rt.army.queueSpawn(g, [{ type: B.type, n, o: { ...B.o } }]); B.n -= n; room -= n;
        }
      }
    }
    // 11/18 k365-cloud-50（中学生 bot 5回中4回倒れ：突きを押すたびに共通の『戦っていない間』が立ち直し、命が一度も戻らず121秒の40のまま尽きた）：
    //   稲生だけ、五秒刃を受けない間は突いていても命がゆっくり戻る（共通の一番遅い戻り・一秒に命の六厘。尽きかけから満タンまで三分足らず）
    if (P?.alive && !rt.over && P.hp < P.maxHp && P.lastHitT > 5 && rt.player.inCombatT > 0) P.hp = Math.min(P.maxHp, P.hp + P.maxHp * 0.006 * dt);
    // 戦う者の範囲（退く者は除く）
    // 12/01 K738：一人ごとに作っていた押し戻しの幅（数の箱）を輪の外へ・番号で回す（alloc_prof で 30コマ 185KB・同じ値）
    if (!rt.timeLimit?.up) for (let i = 0, us = rt.army.units, k = Math.min(dt, 0.25) * 9; i < us.length; i++) {
      const u = us[i];
      if (!u.alive || u.gone || u.group?.routing || u.fleeing || u.group?.order === 'retreat' || u.group?.inouRetiring) continue;
      // K835 の1（12/27）：枠の外で出陣した本人は、一度枠へ入るまで押し戻さない（序で歩かずに待つと、手を離したまま約80m 引きずられた）。?k835z=0 で前
      if (K835Z && u === P && !inField.has(u)) { if (Math.abs(u.pos.x) > XW || u.pos.z > ZS || u.pos.z < ZN) continue; inField.add(u); }
      // 枠の外の者は一コマで枠へ飛ばさず、毎秒九m までで押し戻す（待つ備の隊が枠の外に並ぶと十m 余り飛んで見えた。K281 act bot）
      if (u.pos.x > XW) u.pos.x = Math.max(XW, u.pos.x - k); else if (u.pos.x < -XW) u.pos.x = Math.min(-XW, u.pos.x + k);
      if (u.pos.z > ZS) u.pos.z = Math.max(ZS, u.pos.z - k); else if (u.pos.z < ZN) u.pos.z = Math.min(ZN, u.pos.z + k);
    }
    // 11/17 K358（天王寺の出来に：柴田の段で本人が味方の線から柴田勢へ駆け出すと、組は線に残り本人だけが野原に立った。
    //   描かずの通しで本人の三十m 内の味方 0〜1人・敵 37〜66人）：本人が自分の組から二十m より離れて前へ出た時は、組が本人の所へ寄せて斬り合う。
    //   段の流れ（柴田に押され線が下がる・名塚へ退く）は変えない。二秒に一度・本人の組だけ（兵は足さない）
    if (F.ph === 'shibata' && !(F.supAt > rt.t) && P?.alive && live(F.mates)) {
      F.supAt = rt.t + 2;
      const c = F.mates.center(), d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z);
      if (d > 20 && P.pos.z < c.z - 10) {
        this.moveG(F.mates, { x: P.pos.x, z: P.pos.z + 3 }, 3.4);
        F.mates.onArrive = (q) => this.fight(q, 16);
        if (!F.supSaid) { F.supSaid = true; say(rt, '組頭', '前へ出すぎるな！　味方と並べ！', 2.8); }
      }
    }
    // 林の大旗も大将に付き、討死した場所で倒れる。根元は田の地面に合わせる。
    if (F.hayaFlag && !F.hayaDown && F.hayaBossU?.alive && !F.hayaBossU.gone) {
      const B = F.hayaBossU.pos, x = B.x + 2, z = B.z - 2;
      F.hayaFlag.position.set(x, rt.world.heightAt(x, z), z);
    }
    this.fallBannersTick(rt);
    // 林の大旗が倒れる（竿の根元を軸に一秒半）
    if (F.flagFalling && F.hayaFlag) { const k = Math.min(1, (rt.t - F.flagFalling) / 1.6); F.hayaFlag.rotation.x = k * k * 1.45; if (k >= 1) F.flagFalling = 0; }
    // 柴田の旗は柴田と一緒に動く。信長の旗も
    if (F.shibaFlag) {
      // 戦場を去った旗本の大旗だけを、最後の位置に残さない。
      F.shibaFlag.visible = !!F.shibaU?.alive && !F.shibaU.gone;
      if (F.shibaFlag.visible) F.shibaFlag.position.set(F.shibaU.pos.x + 1.6, F.shibaU.pos.y, F.shibaU.pos.z - 1.2);
    }
    if (F.nobuFlag) {
      // 信長の大旗も本人が戦場を去った後に残さない。大将として遊ぶ時は本人に付ける。
      const lord = rt.G.lord ? P : F.nobuU;
      F.nobuFlag.visible = !!lord?.alive && !lord.gone;
      if (F.nobuFlag.visible) F.nobuFlag.position.set(lord.pos.x + 1.6, lord.pos.y, lord.pos.z + 1.2);
    }
    this.layers(rt);
    if (F.tut) this.tutWatch(rt, dt);
    if ((F.scanT = (F.scanT || 0) - dt) > 0) return;
    F.scanT = 0.25;
    // 遅れて歩き始めた時も、任務を果たしてから締めへ進める。
    if (F.ph === 'after' && !F.codaT) this.coda(rt);
    const L = F.lead?.alive && !F.lead.gone ? F.lead : null;
    if (F.ph === 'scout') {
      // 一度並んだら、戦闘中に隊長が動いても古い移動案内へ戻さない。
      if (!this.scoutRally(rt)) F.scoutJoined = true;
      const text = this.missionHeading(rt);
      if (rt.objectives.find((o) => o.id === 'main')?.text !== text) rt.obj('main', text, 'main');
    }
    if (!F.shinHurtT && live(F.shinG) && live(F.mates)) {
      const c = F.mates.center(), to = { x: c.x - 3, z: c.z + 1 };
      if (['scout', 'hayashi'].includes(F.ph) && F.mates.order === 'attack') { if (F.shinG.order !== 'attack') this.fight(F.shinG, 10); }
      else if (near(F.shinrokuU.pos, to) > 3) { F.shinG.order = 'move'; F.shinG.dest = to; F.shinG.speed = 3; F.shinG.onArrive = (q) => { q.order = 'hold'; }; }
    }
    // 隊列：隊長（組頭）のそばにいた割合（結果の「隊列維持」）
    if (L && !F.ending && ['march', 'van', 'hayashi', 'shibata', 'push'].includes(F.ph)) { F.lineT += 0.25; if (near(L.pos, P.pos) < 14) F.inLine += 0.25; }
    // 遅れると「遅れるな！」、前へ出すぎると「戻れ！」
    if (L && !F.ending && (F.nagT = (F.nagT || 0) - 0.25) <= 0) {
      const d = near(L.pos, P.pos);
      if (F.ph === 'march' && d > 16 && !F.tut) { F.nagT = 8; say(rt, F.capDead ? '組頭' : '隊長', '遅れるな！', 1.6); }
      else if ((F.ph === 'van' || F.ph === 'scout' && F.scoutBack) && P.pos.z < L.pos.z - 18) { F.nagT = 8; say(rt, '隊長', '列へ戻れ！', 1.8); }
    }
    // K654：隊長の手ほどき（歩く→走る→突く→受ける）が済んだら物見へ。手ほどきは tutor() が七十五秒で必ず畳む
    if (F.ph === 'march' && F.tut) this.tutor(rt);
    else if (F.ph === 'march' && !F.tutDone && L && (rt.t >= 22 && near(L.pos, P.pos) < 16 || rt.t >= 40)) this.scout(rt);   // 11/13 K203・K251：列にいれば22秒、立っているだけでも40秒で物見へ進む
    // 物見が二人に減るか七十秒で退く
    if (F.ph === 'scout' && !F.scoutBack && F.scoutG && (aliveIn([F.scoutG]) <= 2 || rt.t - F.phT > 70)) this.scoutBack(rt);
    // 佐久間隊へ合流
    if (F.ph === 'join' && F.sakumaU?.alive && near(F.sakumaU.pos, P.pos) < 9) this.joined(rt);
    // 遅れて着いても進める。待ち時間だけで前衛への合流を済ませない。
    // 12/06 iMac K78（act bot 12/05 2010・12/01 0602・11/30 の流しで『行き先の印に着いても6秒なにも起きない』★★）：前衛の印（隊長の脇）に本人が
    //   百三秒に着いても、林勢が来るのは前衛の段の四十秒目（百二十二秒）で、二十秒立っていた。隊長の十四m 内に四秒いれば、段の二十四秒目から林勢へ進める
    F.vanAt = F.ph === 'van' && L && near(L.pos, P.pos) < 14 ? (F.vanAt || 0) + dt : 0;
    if (F.ph === 'van' && L && (rt.t - F.phT >= 40 && near(L.pos, P.pos) < 14 || rt.t - F.phT >= 24 && F.vanAt >= 4 || rt.t - F.phT >= 70)) this.hayashi(rt);
    // 新六を助ける（下がる途中の新六のそばへ寄る）
    // 11/10 first4：傷を負わずに生き残った新六にも、戦の跡では会える。ピンが新六のまま消えず、締めへ進まなかった。
    if ((F.shinHurtT && rt.t - F.shinHurtT > 3 || F.ending && F.ph === 'after') && !F.shinMet && F.shinrokuU?.alive && near(F.shinrokuU.pos, P.pos) < (F.ending ? 6 : 3.5)) {
      // 救援に間に合わず通り掛かっただけでは、戦後の再会を済ませない。
      if (!F.ending && rt.t - F.shinHurtT < 60) { F.shinMet = true; F.shinMetT = rt.t; F.helped = true; say(rt, '新六', 'すまぬ……助かった。', 2.4); }
      else if (F.ending) { F.shinMet = true; F.shinMetT = rt.t; say(rt, '新六', '……お主も生きておったか。', 2.8); }
    }
    // 林勢を押し合いで六割まで減らしても、隊長の討死は待たずに進む
    if (F.ph === 'hayashi' && !F.capDead && F.contactT && rt.t - F.contactT > 50 && aliveIn(F.haya) <= F.hayaN * 0.45) this.capDown(rt);
    // 柴田は主人公から五十m より近づかない（軍勢の向こう側にいる人）。山田を討つ時だけ三十m まで
    const S = F.shibaU;
    if (S?.alive && F.shibaG && F.shibaOn && !F.shibaBackT && !F.codaT) {
      const minD = F.shibaGo ? 28 : 50, d = near(S.pos, P.pos);
      if (F.shibaGo) {
        const Y = F.yamadaU;
        F.shibaG.order = 'move'; F.shibaG.dest = F.shibaGo;
        if (Y?.alive && near(S.pos, Y.pos) < 4) {
          Y.invuln = false; rt.army.play('eshout', Y.pos, 1.4); rt.army.kill(Y, S);
          rt.after(0.6, () => say(rt, '足軽', '山田殿が！', 1.8));
          F.shibaGo = null; this.moveG(F.shibaG, { x: S.pos.x, z: S.pos.z - 26 }, 2.6);
        }
      }
      if (d < minD) { const k = (minD + 4) / Math.max(1, d); F.shibaG.order = 'move'; F.shibaG.dest = { x: Math.max(-XW + 4, Math.min(XW - 4, P.pos.x + (S.pos.x - P.pos.x) * k)), z: Math.max(ZN + 4, P.pos.z + (S.pos.z - P.pos.z) * k) }; }
    }
    // 押し返し：柴田勢が半ば崩れたら退く
    if (F.ph === 'push' && F.shibaN2 && aliveIn(F.shibaLines) <= F.shibaN2 * 0.55) this.shibaBack(rt);
    // 11/18 見回り（稲生の倒れ）：退く段で本人が北に取り残されたら、本人の組が戻って殿になり、本人の周りで斬り合う（一人で囲まれない）
    if (F.ph === 'retreat' && live(F.mates) && !F.matesBackT && P.pos.z < 70) {
      const c = F.mates.center();
      // 12/11 kaito 33：組が本人の所へ北へ駆け戻ると、退く本人とすれ違い「味方が逆へ走る」に見えた。組はその場で足を止めて北を向いて待ち（殿）、本人が十m に来たら一緒に砦へ退く
      if (c && near(c, P.pos) > 24) { F.matesBackT = rt.t; if (K34) { this.retireG(F.mates, c, 1, true); F.mates.order = 'hold'; F.mates.aggro = 10; F.matesWait = true; } else this.moveG(F.mates, { x: P.pos.x, z: P.pos.z + 4 }, 3.6, 'attack'); }
    }
    if (F.matesWait && F.ph === 'retreat' && live(F.mates) && near(F.mates.center(), P.pos) < 10) { F.matesWait = false; this.retireG(F.mates, this.fortSlot(1, 3), 3.0, true); }
    // 12/11 kaito 31・33：退く間、味方の組は本人を置いて先へ行かない（act・chu の bot が退く段の二十秒で囲まれて倒れた）。
    //   本人より十四m 以上砦の側へ出た組は、その場で北を向いて斬り合い待ち（殿）、本人が八m に来たら一緒に門の前へ退く
    if (K34 && F.ph === 'retreat' && !(F.rgT > rt.t)) {
      F.rgT = rt.t + 1;
      [...F.van, F.sakuma, F.mates].filter(live).forEach((g, i, a) => {
        const c = g.center(), d = near(c, P.pos), slot = this.fortSlot(i, a.length);
        if (!g.rgWait && d > 14 && c.z > P.pos.z + 6 && near(c, slot) > 6) { g.rgWait = true; this.fight(g, 12); g.dest = { ...c }; g.anchor = { ...c }; }
        else if (g.rgWait && (d < 8 || P.pos.z > c.z + 2)) { g.rgWait = false; this.retireG(g, slot, 3.0, true); }
      });
    }
    // 名塚砦に着いたら信長が来る
    if (F.ph === 'retreat' && (near(P.pos, NAZUKA_PT) < 22 && rt.t - F.retreatT > 6 || rt.t - F.retreatT > 75)) this.rally(rt); // 75秒退かずに戦い続けても、物語は進める（K203・11/17 見回り：せっかちは148秒待たされた）
    // 敗走する敵と離脱する新六だけが去る。隊長・組頭らの後退は戦場内の合流なので、遅れた本人から離れても消さない。
    for (const g of F.groups) if (g.routing || g.order === 'retreat' || g.inouRetiring) for (const u of g.units) if ((u.team !== P.team || g === F.shinG) && u.alive && !u.gone && near(u.pos, P.pos) > 70) rt.army.despawn(u);
    // 戦の段だけ流れ矢
    if (['hayashi', 'shibata', 'push'].includes(F.ph)) { const s0 = F.stage; F.stage = 1; strayArrows(rt, 0.25); F.stage = s0; }
    // 立っている主人公の所へ、近い敵が二人まで来る（押し合いの段だけ）
    if ((F.foeT = (F.foeT || 0) - 0.25) <= 0 && ['hayashi', 'shibata', 'push'].includes(F.ph)) {
      F.foeT = 5;
      const list = F.ph === 'hayashi' ? F.haya : F.shibaLines;
      if (!rt.army.nearestEnemy(P, 9, inouEnemyAlive)) {
        // 全員の距離の配列を作って並べず、近い二人だけを同じ順で残す。
        let first = null, second = null, d1 = 50, d2 = 50;
        for (const g of list) if (live(g) && !g.routing && g.order !== 'hold') for (const u of g.units) if (inouEnemyAlive(u) && !u.mounted && !u.invuln) {
          const d = near(u.pos, P.pos);
          if (d < d1) { second = first; d2 = d1; first = u; d1 = d; }
          else if (d < d2) { second = u; d2 = d; }
        }
        if (first) { first.target = P; first.watch = null; first.moveTo = null; }
        if (second) { second.target = P; second.watch = null; second.moveTo = null; }
      }
    }
    // 乱戦の音
    if ((F.dinT -= 0.25) <= 0) {
      F.dinT = 1.4 + Math.random() * 1.2;
      let best = null, bd = 80;
      for (const g of F.groups) { if (!live(g) || g.routing || g.order === 'retreat') continue; const c = g.center(), d = near(c, P.pos); if (d < bd && d > 6 && g.units.some((u) => u.alive && u.target)) { bd = d; best = c; } }
      if (best) { const k = (F.dinK = ((F.dinK || 0) + 1) % 4); rt.army.play(k === 0 ? 'tramp' : k === 1 ? 'shaftContact' : k === 2 ? 'eshout' : 'clash', best, Math.min(1.4, 0.7 + 30 / (bd + 20))); }
    }
  },

  // bot：近い敵を突き、いなければピンへ。退く段は敵に構わずピンへ
  botBrain(b, inp, { goTo, patientStrike }) {
    const p = b.player, u = p.u, F = b.flags;
    const fightPh = ['scout', 'hayashi', 'shibata', 'push'].includes(F.ph);
    if (fightPh) {
      // 案内と同じ備を相手にする。まだ出陣していない柴田勢へ横道にそれない。
      const e = this.missionSignTarget(b, 9);
      if (e) {
        const d = near(e.pos, u.pos);
        if (p.lock && p.lock !== e) inp.e.add('KeyQ');
        p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
        if (d > 2.2) goTo(p, inp, e.pos.x, e.pos.z, 2.2); else inp.k.delete('KeyW');
        patientStrike(p, inp, e, d, true);
        return;
      }
    }
    inp.guardHold = false;
    const T = this.pinTarget(b);
    if (T) goTo(p, inp, T.pos.x, T.pos.z + (T.enemy ? 0 : 2.5), 2.2);
  },
};
ino.history = BASE.history;
// 11/10 first4：追撃停止の後も「戦の跡を歩け」で本人が歩く。bot も歩かせる（止まったまま締めに届かなかった）。
ino.botDuringEnding = (b) => b.flags.ph === 'after' && !b.flags.codaT;
// 旧構成の allies・line・l1・bossG は、この戦では作らない。
// 陣立ての位置と損耗を、現在の前衛・柴田勢・林の旗本に結ぶ。
const depthBind = {
  mae: (rt) => rt.flags.van?.[1],
  hidari: (rt) => rt.flags.van?.[0],
  migi: (rt) => rt.flags.van?.[2],
  shibasaki: (rt) => rt.flags.shibaLines?.[5],
  hayashi: (rt) => rt.flags.hayaBoss,
};
ino.depth = { ...BASE.depth };
for (const side of ['A', 'B']) ino.depth[side] = {
  ...BASE.depth[side],
  sonae: BASE.depth[side].sonae.map((s) => depthBind[s.id] ? { ...s, bind: depthBind[s.id] } : s),
};
ino.date = BASE.date;
ino.timeslip = BASE.timeslip;
ino.unstackBox = { x0: -XW, x1: XW, z0: ZN, z1: ZS }; ino.holdUnstack = true;   // 11/18 ユ三：act bot 236・246秒 林秀貞の備14人が hold のまま (10,-146) に重なる★★。実際に使う定義（inou_1109）にも共通の渦の散らしを掛ける
applyK1212(ino, { common: inouCommon, pinTo, aliveIn, moveG: (g, d, sp, th) => ino.moveG(g, d, sp, th), fight: (g, a) => ino.fight(g, a), retireG: (g, d, sp, ex) => ino.retireG(g, d, sp, ex) });
export { ino as inou_1109 };
