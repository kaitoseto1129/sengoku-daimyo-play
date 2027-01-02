// ======================================================================
// 鳥取城　渇え殺しの段（7:30〜15:00・docs/tottori_spec_1109.md「戦わない戦」）
// 柵の口を守った後、時が飛んで十月。
//   包囲線に穴＝「東の包囲線、突破されました！」。怖いのは敵でなく囲みが破れる事。抜けた者を止める（逃せば城が長く持つ）／
//   何も起きない時間＝東の柵の降人・柵の見張り台から自分で静かな城を見る・斥候の報告を聞く／
//   最後の出撃＝米を求めて打って出た城兵。米俵を抱えて城へ戻ろうとする者がいる。任務は「兵糧を守れ」／
//   明け方＝武器を持たない使者が白い布で来る。使者を本陣へ通す。
// 城の兵は段ごとに減っていく（坂の上に並ぶ城兵が少しずつ倒れ、旗が下りる）。終わると元の開城の段（envoy）へ。
// 入れ方：b_tottori.js で定義の後に wrap(def, K) を一度。def.envoy を包む。
// ======================================================================
import { k15Off, k15Squad, k15Go as timedGo, k15Scenes, k15Fade, k15Rout, k15Charge } from '../oda15_kit.js';
import { fightingCount as k15Live, repelled } from './combat.js';
import { enemyGroup as enemyGroup0, allyGroup, centerOf } from '../bhelp.js';
import { ttKeep } from './side.js';
const enemyGroup = (rt, o, list) => enemyGroup0(rt, ttKeep(o, list), list);   // 12/23：台本の組は K1270 の上限で削らない（side.js ttKeep・?k1223keep=0 で前）
import { evPerson, evRemove } from '../b_ev6.js';
import { applyLook, DAWN, dress } from '../b_inabayama.js';
import { placeGroup, placePlayer, moveOrAsk as moveOrAsk0 } from '../b_opening.js';
// K1756-98（b5 12/29「252秒は画面が真っ暗で、真ん中に釦だけ」）：暗転（k15Fade）の黒の上に移しの釦が先に出ていた → 黒が明けてから釦を出す。?k1756b5=0 で前
const B5 = !/[?&]k1756b5=0\b/.test(globalThis.location?.search || '');
const moveOrAsk = (rt, ...a) => { if (!B5) return moveOrAsk0(rt, ...a); rt.after(3.4, () => { if (!rt.over && !rt.flags.ending && rt.player.u.alive) moveOrAsk0(rt, ...a); }, true); };
import { campWear } from '../kakoi.js';
import { sfx } from '../audio.js';
import { tawara } from '../props.js';
import { ttx } from './wide.js';
// 東の付城（b_tottori.js SIEGE_RING[1]・二十m の箱・口は南 z+10）
const TT_FORT = { x: ttx(82), z: 22 };
const K1219ENV = !/[?&]k1219env=0(&|$)/.test(globalThis.location?.search || '');
const K0102ENV = !/[?&]k0102env=0(&|$)/.test(globalThis.location?.search || '');
const K0102ENV3 = !/[?&]k0102env3=0(&|$)/.test(globalThis.location?.search || '');
const K0102ENV2 = !/[?&]k0102env2=0(&|$)/.test(globalThis.location?.search || '');
// 12/19 クラウド 鳥取の持ち主（天王寺の関所 05:22：段2.5 の百m 内の斬り合い0・本人の討ち取り八〜十分で五〜七人＝★「敵が少ない」）：
//   囲みの穴を抜ける城兵を八→十一人、夜の二の手を七→十一人に（まとまった数で押し寄せる・K781。一の手・俵の組は前のまま・?k1219more=0 で前）
const K1219MINE = !/[?&]k1219mine=0(&|$)/.test(globalThis.location?.search || '');
const K1219MORE = !/[?&]k1219more=0(&|$)/.test(globalThis.location?.search || '');
const K1219BR = !/[?&]k1219br=0(&|$)/.test(globalThis.location?.search || '');
const K1219LG = !/[?&]k1219lg=0(&|$)/.test(globalThis.location?.search || '');
// 12/19 19:00 UTC クラウド 鳥取の持ち主（act bot --mobile 描かず 1846-3 の失敗：段5『柵の見張り台から』で本人が付城の南の柵のすぐ外 (99,36)＝dz 十四に九百五十秒立ち、
//   時切れで負け。箱の外なので口の前へ導かず、見張り台へ真っすぐ西へ向かう線が付城の南の柵の角をかすめて止まっていた）：
//   付城の南の柵際の帯（dz 十二〜十八）にいる時は、まず付城の南西の角の外 (fort.x-14, fort.z+19) へ導いてから見張り台へ（?k1219lg2=0 で前）
const K1219LG2 = !/[?&]k1219lg2=0(&|$)/.test(globalThis.location?.search || '');
const K1224NB = !/[?&]k1224nb=0(&|$)/.test(globalThis.location?.search || '');
const K1219HPOP = !/[?&]k1219hpop=0(&|$)/.test(globalThis.location?.search || '');
const K1219FORT = !/[?&]k1219fort=0(&|$)/.test(globalThis.location?.search || '');
// 12/20 06:00 UTC クラウド 鳥取の持ち主（act bot --mobile 0543 の失敗：段5『柵の見張り台から、城を見よ』で本人が付城の口の前 (86,36)＝dz 十四に千秒立ち、
//   ピンは口の前 (86,37) の一 m 先のまま＝自動の手は着いたと見て歩かず、導きを解く dz 十四半を越えなかった）：口の前の印を dz 十七へ出し、解く所を dz 十三に（?k1220lg=0 で前）
const K1220LG = !/[?&]k1220lg=0(&|$)/.test(globalThis.location?.search || '');
const K1228BH = !/[?&]k1228bh=0(&|$)/.test(globalThis.location?.search || '');   // 穴の十m 内へ初めて来た時の組頭の一言（下の breach の tick）。12/28 13:05：重さの帳 gate（BUDGET_IDS=tottori・同時）比 1.01 で OK＝既定で入れる（?k1228bh=0 で前）。12/28 12:20 クラウド 鳥取の持ち主：十m・直前二秒に台詞が無ければ、の形で act 四本〔達成〕★★囲みの穴0（前は main 四本に一つ・枝 br 四本に二つ）＝既定で入れる。?k1228bh=0 で前
// 12/30 kyou6（全戦の通しで段5 のまま 1486 秒の時切れ一本）：付城の北の柵のすぐ外（dz −10.4）も「箱の中」と数えて南の口を指し、柵へ歩き続けて止まった。
//   付城の周り 143 か所に置いて 5 か所が出られず、五つとも北の柵の外。その帯では西の角の外へ先に導く（?k6kita=0 で前）
const K6KITA = !/[?&]k6kita=0(&|$)/.test(globalThis.location?.search || '');
import * as THREE from 'three';
const EVP = /[?&]k1219evp=0(&|$)/.test(globalThis.location?.search || '') ? {} : { popOk: true };   // 筋書きの人を spawn_hide で端へ移さない

// 最後の寄せの刻限は、予約の連鎖だけでなく戦の更新から確かめる。
// 半秒ごとに調べ、途中再開で時刻が戻った時も次の点検を待ち越さない。

// 到着する役目は、時間だけで果たしたことにしない。
// 11/19 クラウド持ち主 02:45（中学生の bot：段5「東の柵で、城から来た者の話を聞け」が448→1081秒と六百秒止まり、
//   本人は印「東の柵」に着いたまま。0.5秒ごとの予約の連鎖が途切れていた）：行き先を F.ttGo に覚え、下の wrap の update からも
//   着きを確かめる（一度しか呼ばない）。印の十二m 内で九十秒、または二百秒経っても着かなければ着いた事にして先へ送る（K175）。
const k15Go = (rt, id, pos, r, text, label, fn, o = {}) => {
  let fired = false;
  const go = (r2) => {
    if (fired) return;
    fired = true;
    if (rt.flags.ttGo?.id === id) rt.flags.ttGo = null;
    // 着いた後の台詞の間もピンを切らさない（関所3）：着いた所に残し、次の行き先で置き換える
    const p = typeof pos === 'function' ? pos() : pos;
    if (p) { const at = { x: p.x, z: p.z }; rt.marker('k15', () => at, label, { h: o.h || 3, guideAlways: true }); }
    fn(r2);
  };
  rt.flags.ttGo = { id, pos, r, t0: rt.t, near: null, go, canArrive: o.canArrive };
  timedGo(rt, id, pos, r, text, label, go, { ...o, limit: Infinity });
};

export function wrap(def, K) {
  const update = def.update;
  def.update = function (r, dt) {
    update.call(this, r, dt);
    // 使者の段も下の到着見張りで救う。時間だけで交渉を飛ばさない。
    const TG = r.flags.ttGo;
    if (TG && r.flags.k15stage === 'hunger' && !r.over && !r.flags.ending && r.player?.u?.alive !== false) {
      const p = typeof TG.pos === 'function' ? TG.pos() : TG.pos, me = r.player.u.pos;
      const d = p ? Math.hypot(me.x - p.x, me.z - p.z) : 0;
      if (d < 12) { if (TG.near == null) TG.near = r.t; } else TG.near = null;
      // 11/19 07:40 UTC クラウド持ち主（中学生の bot 499秒：印「東の柵」の十m 内に立ったまま六秒なにも起きない）：
      //   着きの輪が六m で、印の手前八〜十m で止まる人には九十秒何も起きなかった。十m 内に二秒立てば着いた事にする
      if (d < 10) { if (TG.near10 == null) TG.near10 = r.t; } else TG.near10 = null;
      // 使者の迎えなどは、本人だけ印に着いても相手の到着を待つ。
      const near = d < TG.r || (TG.near10 != null && r.t - TG.near10 > 2) || (TG.near != null && r.t - TG.near > 90);
      if (p && near && (!TG.canArrive || TG.canArrive())) {
        if (r.flags.k15at?.id === TG.id || !r.flags.k15at) { r.flags.k15at = null; r.unmark('k15'); }
        TG.go(r);
      }
    }
    // 使者の印が動いても、柵の口で待つ本人から迎えの判定を続ける。
    if (r.flags.ttEnvoyWatch && r.flags.k15stage === 'hunger' && !r.over && !r.flags.ending && r.player?.u?.alive !== false) {
      r.flags.ttEnvoyWatch();
    }
    const BG = r.flags.ttBreachGo;
    if (BG && !BG.done && r.flags.k15stage === 'hunger' && !r.over && !r.flags.ending && r.t - BG.t0 > 70) {
      if (r.flags.k15at?.id === 'hg-breach' && r.flags.ttGo?.id === 'hg-breach') {
        const p = r.player.u.pos, at = r.flags.ttGo.pos;
        if (Math.hypot(p.x - at.x, p.z - at.z) < 15) {
          r.flags.k15at = null; r.unmark('k15'); r.flags.ttGo.go(r);
        } else BG.expire();
      } else BG.expire(); // 行き先が古い予約に上書きされても、穴を守れなかった結果へ進める
    }
    // 穴の斬り合いの見張りも、予約が二秒途切れたらここから回す
    if (BG && BG.tick && r.flags.ttBreachFight && r.flags.k15stage === 'hunger' && !r.over && r.t - BG.tickT > 2) BG.tick();
    const check = r.flags.ttStoreCheck;
    if (!check) return;
    if (r.over || r.flags.ending || r.flags.k15stage !== 'hunger') {
      r.flags.ttStoreCheck = null; return;
    }
    // 11/18 K358：前の段の遅れた予約が行き先（k15at）を書き換えても、兵糧の段の見張りを外さない
    //   （act bot が「柵の口の兵糧を守れ」のまま十五分止まった）。行き先を兵糧の俵へ戻して見張りを続ける。
    if (r.flags.k15at?.id !== 'hg-store' && check.store) r.flags.k15at = check.store;
    if (r.t < check.last) check.next = r.t;
    check.last = r.t;
    if (r.t >= check.next) { check.next = r.t + 0.5; check.tick(); }
  };
  const envoy = def.envoy;
  def.envoy = function (r) {
    const F = r.flags;
    if (k15Off(r) || F.hungerDone || F.step !== 2.5) return envoy.call(this, r);
    if (F.k15stage === 'hunger') return;
    start(r, K, () => {
      r.unmark('k15'); F.hungerDone = true; F.k15on = false; F.k15fight = false;
      F.k15stage = 'envoy'; F.k15at = null; F.ttGo = null; F.ttEnvoyWatch = null;
      if (F.ttDawn) F.ttDawn.closed = true;
      F.stepT = r.t; envoy.call(this, r);
    });
  };
}

// 坂の上に並ぶ城兵（遠くから見える、減っていく城の兵）
function wallMen(rt, K) {
  const G = K.GATE, list = [];
  for (let i = 0; i < 3; i++) {
    const g = enemyGroup(rt, { fixed: true, noAI: true, name: '木戸の上の城兵', faction: 'mori', anchor: { x: G.x - 10 + i * 10, z: G.z - 8 }, facing: 0, width: 5, aggro: 0, morale: 50 },
      dress([{ type: 'ashigaru', n: 6, o: { keep: true } }], K.HUNGRY));
    K.hungryLook?.(g);
    for (const u of g.units) { u.noTarget = true; u.invuln = true; }
    // 12/20 03 UTC クラウド 鳥取の持ち主（act bot --mobile 0259 の★：『木戸の上の城兵』が move・行き先 (-46,-59) のまま (-27,-93) の山道で二十秒動かず）：
    //   共通の新手を隠す部品（spawn_hide.js）が坂の上に並べた城兵を山の端へ移して歩かせ、noAI なので一歩も来なかった（荷の列 0353 と同じ根）。
    //   木戸の上で見えている城兵なので、移さずその場に出す（nida.js の popOk と同じ・?k1220pop=0 で前）
    if (!/[?&]k1220pop=0(&|$)/.test(globalThis.location?.search || '')) g.popOk = true;
    // 12/26 06 UTC クラウド 鳥取の持ち主（act bot --mobile 0545 の二本の跡 docs/evidence_cloud_1226/tottori_0540/pos_0545_*.txt）：
    //   開戦六十秒の後、共通の総掛かり（all_out.js の na）が noAI を外して前線へ歩かせ（250〜270秒・行き先 (-30,20)(40,20) など）、
    //   木戸の上の三組が塀の下 (-7,-84)〜(57,-80) をうろつき、一本は 433秒に崩れて坂を (31,-130) まで逃げた（02:55 の★★ 六人 move の重なりの根）。
    //   もう一本 0559 と 0610 の三本は、元の戦の勝ち（455秒ごろ）で続きの段の部品（tokugawa_more.js の k652m）が敵の組を全部崩し、使いの段に木戸の上から逃げ散った
    //   （罠の跡 pos_trap.txt：R@455 tokugawa_more.js:300 < oda_more2.js win。木戸が開く前に塀の上が空になる）。
    //   飢えで減っていく木戸の上の兵は持ち場から動かさない固い止め（noAIFirm）・崩れない（noRout・勝ちの崩しも外す keepOnWin＝太田の開城の使者と同じ印）にする。
    //   坂を下りるのは開城の余韻（kaijo.js）の時だけ。?k1226wf=0 で前
    if (!/[?&]k1226wf=0(&|$)/.test(globalThis.location?.search || '')) { g.noAIFirm = true; g.noRout = true; g.keepOnWin = true; }
    list.push(g);
  }
  return list;
}
// 城の兵を n 人倒す（飢えで倒れる）
function starve(rt, gs, n) {
  for (const g of gs) for (const u of g.units) {
    if (n <= 0) return;
    // 救助待ちの者も alive は真。すでに倒れた兵を再び選んで人数を減らさない。
    if (!alive(u)) continue;
    u.invuln = false; u.noTarget = false;
    try { rt.army.kill(u, null); } catch (e) { rt.army.despawn(u); }
    n--;
  }
}

// 月が変わる暗転で夜討ちの帰還を終える。柵で詰まった古い寄せを見回りへ持ち越さない。
export function settleSallies(rt, K) {
  // 舟の番も前の戦から残る。柵越しに古い敵を追い続けないよう、暗転中に城側へ戻す。
  const returning = [...(rt.flags.sallies || []), ...(rt.flags.bankGroups || [])];
  for (const [i, g] of returning.entries()) {
    g.onArrive = null; g.path = null; g.pathIdx = 0; g.focus = null;
    g.noAI = true; g.order = 'hold'; g.fire = false;
    g.aggro = 0; g.seekRange = 0; g.retreatOnly = false;
    g.ttRetreat = false; g.ttReturned = true;
    g.formation = 'line'; g.width = 4;
    g.anchor.x = K.GATE.x + (i - 1) * 8; g.anchor.z = K.GATE.z - 18;
    g._face = g.facing = 0; g._slotFit = null; g._routeCols = 0;
    for (const u of g.units) {
      u.target = null; u.atk = null; u.swing = null; u.watch = null;
      u.noTarget = true;
      if (!u.alive || u.dying || u.downed || u.hp <= 0 || u.gone || u.woundOut || u.rearWound) continue;
      const at = g.slotPos(u.slot, g.initial);
      u.fleeing = false; u.moveTo = null; u.heading = 0;
      u.pos.x = at.x; u.pos.z = at.z; u.pos.y = rt.world.heightAt(at.x, at.z);
    }
  }
}

// 抱えた米俵・白い布（使い回す形と材質）
let LOOK = null;
function looks() {
  if (LOOK) return LOOK;
  const bale = new THREE.CylinderGeometry(0.24, 0.24, 0.66, 8); bale.rotateZ(Math.PI / 2);
  const pole = new THREE.CylinderGeometry(0.02, 0.02, 2.2, 5); pole.translate(0, 1.1, 0);
  const cloth = new THREE.PlaneGeometry(0.55, 0.7); cloth.translate(0.29, 1.8, 0);
  LOOK = { bale, pole, cloth,
    straw: new THREE.MeshStandardMaterial({ color: 0xbfa66e, roughness: 0.95 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x5a4630, roughness: 0.9 }),
    white: new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: 0.9, side: THREE.DoubleSide }) };
  return LOOK;
}
function holdBale(u) {
  if (!u?.mesh || u.ttBale) return;
  const L = looks(), m = new THREE.Mesh(L.bale, L.straw);
  m.position.set(0, 1.42, 0.28); u.mesh.add(m); u.ttBale = m;
}
function dropBale(u) { if (u?.ttBale) { u.ttBale.parent?.remove(u.ttBale); u.ttBale = null; } }
function whiteCloth(u) {
  if (!u?.mesh || u.ttWhite) return;
  const L = looks(), g = new THREE.Group();
  g.add(new THREE.Mesh(L.pole, L.wood), new THREE.Mesh(L.cloth, L.white));
  g.position.set(0.35, 0, 0.1); u.mesh.add(g); u.ttWhite = g;
}
// 白旗を迎えた朝から停戦する。退却の到着処理や古い狙いを交渉へ持ち越さない。
function ceasefire(rt) {
  for (const g of rt.army.groups) {
    g.order = 'hold'; g.path = null; g.pathIdx = 0; g.onArrive = null;
    g.focus = null; g.fire = false; g.aggro = 0; g.seekRange = 0; g.noRout = true;
    g.routed = false; g.ttRetreat = false; g.retreatOnly = false;
    for (const u of g.units) {
      u.noTarget = true; u.target = null; u.atk = null; u.swing = null; u.watch = null; u.dmg = 0;
      if (alive(u)) { u.fleeing = false; u.moveTo = null; }
    }
  }
}
const alive = (u) => u.alive && u.hp > 0 && !u.dying && !u.gone && !u.downed && !u.woundOut && !u.rearWound;

function start(rt, K, done) {
  const F = rt.flags, G = K.GATE, FZ = K.FENCE_Z;
  F.k15stage = 'hunger'; F.k15on = true; F.k15fight = false;
  // 11/19 クラウド持ち主（中学生の bot：段5の四分の間、夜討ちの「柵の内の守り場」の輪が残り、囲みの穴・東の柵・俵の印と並んで、
  //   本人が守り場（10,20）と穴の間を行き来した）：段4の守り場の案内はここで消す（段6の始めで消すのと同じ）
  rt.unmark('return');
  F.ttSiege = F.ttSiege ?? 100;   // 包囲の保ち具合（内の値。画面に出さず、旗と城の静けさで見せる）
  const stop = () => F.k15stage !== 'hunger';
  let walls = null;
  // 城の旗を少しずつ下ろす（始め＝並ぶ／中＝減る／終わり＝ほとんど無い）
  const lowerFlags = (keep) => { const fl = F.castleFlags || []; fl.forEach((f, i) => { if (i >= Math.ceil(fl.length * keep)) f.visible = false; }); };
  // 城は見張り台から本人が見る。斥候の報告で視点を奪わず、旗と城兵の変化を残す。
  k15Fade(rt, () => {
    settleSallies(rt, K);
    applyLook(rt, { ...DAWN, time: 'dusk', sun: 0xd8a070, sunI: 0.9, glow: 0.18 });
    rt.world.lookDark = false;
    if (F.farFires) F.farFires.visible = true;
    moveOrAsk(rt, G.x + 6, FZ + 14, Math.PI, '見張り台へ登る');
    if (F.hachi && !F.hachi.routed) placeGroup(rt, F.hachi, G.x, FZ + 10);
    k15Squad(rt, G.x + 10, FZ + 18);
    walls = wallMen(rt, K);
    F.k15walls = walls;
  }, '十月　囲んで百日', '包囲は続く。待つことが、攻めになる');
  k15Scenes(rt, [
    [2.5, () => rt.say('斥候', '申し上げます。城内、兵糧尽きかけております', 4)],
    [4.5, () => rt.say('組頭', '急ぐな。囲みさえ破れねば、城は自ら弱る', 4)],
    [5, () => { sfx('messenger', 0.6); rt.say('使番', '申し上げます！　東の包囲線、突破されました！', 4); }],
  ], breach, stop);

  // 付城の箱（東の脇も）に本人がいれば、南の口の前の行き先を返す（無ければ null）
  const fortOut = () => {
    const p = rt.player.u.pos, dx = p.x - TT_FORT.x, dz = p.z - TT_FORT.z;
    return dx > -10 && dx < 15 && dz > -12 && dz < 12 ? { x: dx > 10 ? TT_FORT.x + 13 : TT_FORT.x, z: TT_FORT.z + 15 } : null;
  };
  if (K1219MINE) F.ttFortBox = { x0: TT_FORT.x - 10, x1: TT_FORT.x + 15, z0: TT_FORT.z - 12, z1: TT_FORT.z + 12 };
  // 包囲線に穴：数人でも抜ければ、外から米を運び込める。敵より、囲みが破れる事が怖い
  function breach() {
    F.ttBreachEscaped = false; F.ttBreachCall = false; F.ttBreachAtHole = false;
    const from = { x: G.x + 42, z: FZ + 16 }, far = { x: G.x + 58, z: FZ + 62 };
    // 11/19 クラウド持ち主（中学生の bot：印「囲みの穴」が柵の外（68,74）へ動き、本人が百m 迷って百十秒この段が続いた）：
    //   隊の anchor に印と同じ物を渡していたので、隊が抜けて行くとピンも動いた。写しを渡す（俵の列の nida.js と同じ根）
    // 11/19 クラウド持ち主（act bot：穴の六人は士気四十で、着く前に味方の組に崩され、本人の前は逃げる二人だけ。
    //   段5の見回り百秒で斬り合いが一度も無かった）：抜ける者を組頭の侍と八人にし、士気を柵の口の城兵と同じ五十五へ。
    //   飢えた城兵は米のために死に物狂いで抜ける（史料の渇え殺しの記事）。数は柵の口の一組（十一）より少なく保つ
    const run = enemyGroup(rt, { fixed: true, name: '囲みを抜けた城兵', faction: 'mori', anchor: { ...from }, facing: Math.PI, width: 3, aggro: 0, morale: 55 },
      dress([{ type: 'samurai', n: 1, o: { name: '城兵の組頭', flag: 'mori', flagScale: 0.6 } }, { type: 'ashigaru', n: K1219MORE ? 11 : 8, ...(K1224NB ? { o: { keep: true } } : {}) }], K.HUNGRY));
    // 12/24 10:40 UTC クラウド 鳥取の持ち主（act bot --mobile 描かず 1027 の340秒〔失・倒れた〕：段5 で受けた傷 弓 180 のほぼ全部が『囲みを抜けた城兵』の弓（十一〜十七m・一矢九）。
    //   共通の混ぜ（bhelp.js mixList・毛利の弓二割）が、米を求めて柵を抜け走る飢えた足軽に弓を持たせていた）：抜け走る者は槍と刀だけ（o.keep で混ぜない・?k1224nb=0 で前）
    // 士気は campWear の上限で四十へ下がっていた（11/19 act bot：着いて十秒・一人討たれて崩れた）。疲れだけ残し、士気は五十五のまま
    K.hungryLook?.(run); campWear(run, 50, 55);
    // 12/19 23:45 UTC クラウド 鳥取の持ち主（act bot --mobile 描かず 2340 の一秒の跡：『囲みを抜けた城兵』十人が穴 (52,28) でなく西の端 (-278,-104) に出て、
    //   百秒かけて穴へ歩く間に段の上限が来て、本人は穴で百秒なにも斬らず＝段5 の討ち取り0。夜の『米を求める城兵』『米俵を狙う城兵』も城の坂 (10,0) でなく
    //   (-28,-107) に出ていた）：共通の spawn_hide.js が戦の途中の新手とみて端へ移していた。筋書きの組なので出た所に置く（使者の EVP と同じ popOk・?k1219hpop=0 で前）
    if (K1219HPOP) run.popOk = true;
    // 12/19 07:55 UTC クラウド 鳥取の持ち主（act bot --mobile 描かず 0745 の一秒の跡：十一人が四十五〜五十秒の十四秒で、
    //   本人の組と栗谷の囲み 備 2 に討たれ、本人の討ち取り0＝【未】段5 の本人の討ち取り0）：本人でない兵の刃を四分の一に（?k1219mine=0 で前）
    if (K1219MINE) run.npcTakeMult = 0.25;
    rt.banner('囲みに穴', '東の柵の間を、城の者が抜けた');
    rt.after(3, () => {
      if (stop() || run.routed) return;
      run.fixed = false; run.order = 'path'; run.formation = 'column'; run.path = [[far.x, far.z]]; run.pathIdx = 0;
      run.onArrive = () => {
        run.onArrive = null;
        if (stop() || F.k15at?.id !== 'hg-breach' && !F.ttBreachFight) return;
        // 討死・深手・敗走・停戦の後の到着通知では、補給を通したことにしない。
        // 柵の穴の役目は残し、本人が戻って封鎖したことを確かめる。
        if (rt.over || !k15Live(run)) return;
        // 抜けられた：一度のしくじりで負けにはしない。その分、城が長く持つ
        for (const u of run.units) if (alive(u) && !u.fleeing && !u.noTarget) rt.army.despawn(u);
        F.ttLeak = (F.ttLeak || 0) + 1; F.ttSiege -= 30;
        F.ttBreachEscaped = true;
        rt.unmark('k15foe'); F.k15fight = false; F.ttBreachFight = false;
        rt.say('組頭', '抜けられた……　外の者が米を運び込むぞ。その分、城は長う持つ', 4.5);
      };
    }, true);
    rt.marker('k15foe', centerOf(run), '囲みを抜けた城兵', { red: true, group: run });
    // 崩れた城兵を追わせず、抜けられた柵の穴へ戻って封鎖する。
    const arrived = () => {
      if (F.ttBreachGo) F.ttBreachGo.done = true;
      // 抜けられても穴へ戻る役目と印を残す。戻った後に封鎖し、撃退の手柄にはしない。
      if (F.ttBreachEscaped) {
        rt.say('組頭', '柵を立て直せ。抜けた者は追うな。これ以上、米を通すな', 4);
        rt.after(5, quiet, true);
        return;
      }
      F.k15fight = true; F.ttBreachFight = true; run.onArrive = null;
      // 12/19 クラウド 鳥取の持ち主（act bot 0339 の POSLOG：穴に着いた後、二十二m より遠くへ逃げる城兵を追って東の付城の脇 (97,22) まで出て、
      //   城兵が離れると行き先が無く六十秒立ち尽くした）：斬り合いの間も、近くに敵がいない時は穴へ戻る（bot の行き先・?k1219fort=0 で前）
      // 12/19 08:05 UTC 同（act bot 0749 二本の一秒の跡：避け足で東の付城の箱 (77〜86,26〜34) へ入り、西の柵に当たって
      //   十m 先の城兵へ四十秒寄れず討ち取り0）：付城の箱の内では穴への行き先を南の口の前へ（見張り台の lookGuide と同じ）・避け足で箱へ入らない（b_tottori.js botCoverBlocked・?k1219mine=0 で前）
      if (K1219FORT) F.k15at = { id: 'hg-breach-hold', at: () => (K1219MINE && fortOut()) || from, r: 6, t0: rt.t, fight: true };
      // 本人が穴に着いたら、退き道の無い城兵は斬り合う。崩すのは下の見張り（減ったか百秒）の k15Rout に任せる
      // 11/19 08:17 UTC クラウド持ち主（歴史好き bot 310秒：穴の城兵が寄せ先＝自分の真ん中で棒立ち）：寄せ先を本人の足もとへ
      if (k15Live(run)) { const me = rt.player.u.pos; k15Charge(rt, run, { x: me.x, z: me.z }); run.noRout = true; }
      rt.say('足軽', '戻れ！　ここは通さぬ！', 3);
      const t0 = rt.t;
      F.ttBreachSayT = rt.t;
      const tick = () => {
        if (stop() || rt.over) return;
        if (F.ttBreachGo) { F.ttBreachGo.tick = tick; F.ttBreachGo.tickT = rt.t; }
        // 11/18 クラウド持ち主 05:10：斬り合いの最中に城兵が穴を抜けきると（run.onArrive が ttBreachFight を下ろす）、
        //   この見張りが黙って終わり、次の段（静かな見張り台）へ進まなかった。抜けられた時も柵を立て直して次へ送る
        if (!F.ttBreachFight) {
          if (F.ttBreachEscaped) { rt.say('組頭', '柵を立て直せ。抜けた者は追うな。これ以上、米を通すな', 4); rt.after(5, quiet, true); }
          return;
        }
        const left = k15Live(run), me = rt.player.u.pos;
        const near = Math.hypot(me.x - from.x, me.z - from.z) < 30;
        // 12/19 11:35 UTC クラウド 鳥取の持ち主（act bot 1126 の243秒★：印「囲みの穴」に着いて六秒、台詞も敵の寄りも無い＝抜けた城兵はまだ二十m 余り先）：
        //   着いて三秒、二十m 内に城兵がいなければ組頭が寄せ返す城兵を告げ、穴の城兵の寄せ先を本人の足もとへ掛け直す（一度・?k1219br=0 で前）
        if (K1219BR && !F.ttBreachCall && left > 0 && rt.t - t0 > 3 && !run.units.some((u) => alive(u) && !u.fleeing && Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 20)) {
          F.ttBreachCall = true; F.ttBreachSayT = rt.t;
          rt.say('組頭', '来るぞ！　米を負うた城兵が、穴へ駆け戻って来る。柵の前で止めよ', 4);
          k15Charge(rt, run, { x: me.x, z: me.z });
        }
        // 12/28 11:30 UTC クラウド 鳥取の持ち主（act bot --mobile 描かず 1115-2 の POSLOG：着き〔穴の十五m〕は印が櫓の南の曲がり角 (34,36) を指したまま (45,33) で起き、
        //   着きの台詞「戻れ！」の後に印が穴 (52,28) へ置き直された。本人がその新しい印の十m 内へ来た時は台詞から二秒余り過ぎ、城兵はまだ六十m 先
        //   ＝★★『着いて6秒・囲みの穴』の根。09:12 の枝 tottori-br は一言を着いて八秒までに言う形で、九秒より後に穴へ来た本人には黙ったままだった）：
        //   着いて一秒半より後に、本人が初めて穴の九m 内へ来た時、二十m 内に城兵がいなければ組頭が一言（穴の前で迎え討て）・城兵の寄せ先を本人の足もとへ（一度・?k1228bh=0 で前）
        if (K1228BH && !F.ttBreachAtHole && Math.hypot(me.x - from.x, me.z - from.z) < 10) {
          F.ttBreachAtHole = true;
          if (left > 0 && rt.t - (F.ttBreachSayT ?? -99) > 2) {   // 12/28 12:20：自動の手の着き（十m）の時に二秒内の台詞が無ければ言う（二十m 内の城兵の有無で黙らない）
            F.ttBreachSayT = rt.t;
            rt.say('組頭', 'ここが穴じゃ。戻る城兵を、柵の前で迎え討て', 3.5);
            k15Charge(rt, run, { x: me.x, z: me.z });
          }
        }
        // 近くで待っただけでは穴をふさいだ扱いにしない。城兵が実際に減るまで守る。
        const sealed = near && repelled(rt, 0, 0, from) && (left <= 1 || left <= 3 && rt.t - t0 > 45);
        if (sealed || rt.t - t0 > 100) {
          F.ttBreachFight = false; F.k15fight = false; run.onArrive = null;
          if (F.k15at?.id === 'hg-breach-hold') F.k15at = null;
          k15Rout(rt, run, K.CASTLE); rt.unmark('k15foe');
          if (sealed) {
            F.ttSiege = Math.min(100, F.ttSiege + 10);
            rt.award((t) => t.side.push('包囲の穴をふさいだ'), '包囲の穴をふさいだ');
            rt.say('組頭', '穴はふさいだ。柵を立て直せ。城の者は山へ逃げ戻った', 4);
          } else {
            // 上限で段を終えても、離れた本人の守備成功にはしない。
            F.ttLeak = (F.ttLeak || 0) + 1; F.ttSiege -= 30;
            rt.say('組頭', '囲みの穴を守り切れなんだ。外から米が入れば、城は長う持つ', 4);
          }
          rt.after(5, quiet, true);
          return;
        }
        rt.after(0.5, tick, true);
      };
      tick();
    };
    // 11/19 クラウド持ち主（中学生の bot：印「囲みの穴」の段が400→1260秒と八百秒止まり時間切れ。本人は柵の内（z15）で印の13m 手前）：
    //   ①印は柵の外の穴（z28）なので、柵の内から届く十五m で着いた事に②段の見張り（0.5秒ごとの予約）が途切れても、
    //   七十秒で着いた事にして先へ送る（使者の段の ttDawn と同じ見張り・下の wrap の update）
    F.ttBreachGo = { t0: rt.t, arrived, done: false, expire: () => {
      F.ttBreachGo.done = true; F.ttGo = null; F.k15at = null;
      run.onArrive = null; k15Rout(rt, run, K.CASTLE);
      rt.unmark('k15'); rt.unmark('k15foe');
      if (!F.ttBreachEscaped) { F.ttLeak = (F.ttLeak || 0) + 1; F.ttSiege -= 30; }
      rt.say('組頭', '囲みの穴を守り切れなんだ。これ以上、米を通すな', 4);
      rt.after(5, quiet, true);
    } };
    // 櫓（40,20）の南を回って穴へ向かう。到着判定は実際の穴のままにする。
    const turn = { x: G.x + 24, z: FZ + 24 };
    let pastLookout = false;
    const guide = () => {
      const p = rt.player.u.pos;
      if (p.z >= turn.z - 2 || p.x >= G.x + 36) pastLookout = true;
      return pastLookout ? from : turn;
    };
    k15Go(rt, 'hg-breach', from, 15, '東の囲みの穴をふさげ', '囲みの穴', arrived, { guide });
  }

  // 何も起きない時間が怖くなる：戦わず、城が静かになっていくのを見る
  function quiet() {
    if (stop()) return;
    lowerFlags(0.6); starve(rt, walls, 3);
    // 11/18 クラウド持ち主 08:40：通しが500〜540秒（4〜7分を越える）。穴（G.x+42）→西の柵（G.x-24）→見張り台（G.x+30）と
    //   柵沿いを百二十m 往復していたので、降人は見張り台の手前の柵へ来させる（歩きの二十秒余りを削る）
    // 櫓の脚を横切らず、柵の内側から降人と城を見られる場所へ導く。
    const look = { x: G.x + 24, z: FZ + 18 };
    // 12/19 クラウド 鳥取の持ち主（act bot --mobile 0332-2・0339 の POSLOG：穴の城兵を追って東の付城（x86 z22・二十m の箱・口は南）の東の脇 (97,22) へ出た本人が、
    //   見張り台 (34,30) へ真っすぐ西へ向かい付城の柵に当たって五十秒〜八百秒動けず、一本は時切れで負け）：付城の箱とその東の脇にいる時は、
    //   ピンを付城の南の口の前へ出して回らせる（着きは見張り台のまま・?k1219fort=0 で前）
    const lookGuide = () => {
      const p = rt.player.u.pos, dx = p.x - TT_FORT.x, dz = p.z - TT_FORT.z;
      // 12/19 09:40 UTC クラウド 鳥取の持ち主（act bot --mobile 0916 の失敗：本人が付城の南の柵際 (85,34)＝箱の際 dz=12 に立ち、ピンが口の前 (86,37) と
      //   見張り台 (34,30) を九百秒行き来した）：一度口の前へ導いたら、口の前の輪（dz 十四半）へ出るまで導きを続ける（?k1219lg=0 で前）
      if (K6KITA && dx > -12 && dx < 4 && dz > -16 && dz < -9.9) { F.ttLookG = false; return { x: TT_FORT.x - 17, z: TT_FORT.z - 14 }; }
      const inBox = dx > -10 && dx < 15 && dz > -12 && dz < 12;
      const keep = K1219LG && F.ttLookG && dx > -12 && dx < 17 && dz > -12 && dz < (K1220LG ? 13 : 14.5);
      if (K1219FORT && (inBox || keep)) { F.ttLookG = true; return { x: dx > 10 ? TT_FORT.x + 13 : TT_FORT.x, z: TT_FORT.z + (K1220LG ? 17 : 15) }; }
      F.ttLookG = false;
      if (K1219LG2 && dx > -12 && dx < 17 && dz >= 12 && dz < 18) return { x: TT_FORT.x - 14, z: TT_FORT.z + 19 };
      return look;
    };
    // 11/18 夜50-34（300秒の写真・初めての人の目）：西の柵から見張り台へ歩く間、二万の囲みの柵に番の兵が一人もおらず、本人ひとりが夜の野を歩いた。
    //   柵の内に槍の番を二組（本物・戦わない）立てて城を向かせ、その夜の出撃の暗転で下げる。
    if (!F.ttFenceWatch) F.ttFenceWatch = [[G.x - 8, FZ + 3], [G.x + 42, FZ + 8]].map(([x, z]) => allyGroup(rt,
      { fixed: true, fullStrength: true, stay: true, noAI: true, name: '柵の番', anchor: { x, z }, facing: Math.PI, order: 'hold', width: 9, aggro: 0 },
      [{ type: 'ashigaru', n: 6, o: { keep: true } }]));
    for (const g of F.ttFenceWatch) for (const u of g.units) u.noTarget = true;
    rt.banner('十月の半ば', '城から、炊ぐ煙が上がらなくなった');
    // 12/05 クラウド 鳥取の持ち主（せっかち bot 510秒＝一戦4〜7分を越える。段5 の 268→313秒＝降人の柵 22秒・見張り台 23秒）：
    //   降人は見張り台の前の柵へ来させ、話と静かな城を一つの所で見せる（印は一つ・歩きと待ちを一度に）。台詞は削らず重ならない幅で続ける。
    k15Scenes(rt, [
      [2, () => { sfx('kane', 0.2); rt.say('組頭', '柵に降人じゃ。見張り台で話を聞け', 3.5); }],
    ], () => k15Go(rt, 'hg-look', look, 6, '柵の見張り台から、城を見よ', '見張り台', () => {
      const man = evPerson(rt, 1, '吉川の足軽', { x: look.x - 3, z: FZ - 4 }, 0, { calm: true, g: { ...EVP } });
      K.hungryLook?.(man);
      // 12/05 クラウド 鳥取の持ち主（歴史好き bot --mobile 340秒★★「敵が近いのに供回り5人が棒立ち」＝槍を捨てて膝をつく降人を、狙える敵と数えていた）：
      //   降人は討つ相手でない。味方も狙わない（noTarget。柵の番と同じ）。u.surrender は時が来ると消す印なので使わない
      for (const u of man.units) { u.noTarget = true; u.target = null; }
      rt.banner('降人', '城から逃げて来た足軽が、槍を捨てて膝をつく');
      // 一番怖い場面：柵の上から城を見る。何も動いていない
      const extra = F.ttLeak ? [
        [4, () => rt.say('組頭', '抜けた者が運んだ米で、城はまだ持つ。待つしかない', 4.5)],
        [4.5, () => { lowerFlags(0.2); sfx('kane', 0.15); }],
      ] : [];
      k15Scenes(rt, [
        [2.5, () => rt.say('吉川の足軽', 'お助けを……　城では、馬まで食い尽くし申した', 4.5)],
        [4.5, () => rt.say('吉川の足軽', '式部少輔様も、城の者を助けたいと仰せです', 4.5)],
        [4.5, () => { starve(rt, walls, 3); rt.say('組頭', '本陣へ送れ。歩けぬなら肩を貸してやれ', 4.5); }],
        [4.5, () => { evRemove(rt, man); rt.award((t) => t.side.push('降人から城の様子を聞いた'), '降人から城の様子を聞いた'); rt.say('斥候', '申し上げます。城内、死人が出ております', 4); }],
        [4, () => { starve(rt, walls, 4); lowerFlags(0.3); sfx('kane', 0.15); rt.say('足軽', '……静かになったな。戦わずとも、城の者は弱ってゆく', 4.5); }],
        ...extra,
        [4.5, () => { lowerFlags(0.15); rt.award((t) => t.side.push(F.ttLeak ? '囲みを保った（一度抜けられた）' : '囲みを破らせなかった'), '囲みを保った'); }],
      ], night, stop);
    }, { guide: lookGuide }), stop);
  }

  // その夜：最後の出撃。勝つためでなく、生き延びるための米を求めて
  function night() {
    if (stop()) return;
    const S = { x: G.x + 22, z: FZ + 22 };
    k15Fade(rt, () => {
      for (const g of F.ttFenceWatch || []) evRemove(rt, g);
      F.ttFenceWatch = null;
      applyLook(rt, K.FENCE_NIGHT);
      rt.world.lookDark = true;
      rt.world.mountU.hazeCol.value.copy(rt.world.scene.fog.color);
      moveOrAsk(rt, S.x - 3, S.z + 4, Math.PI, '兵糧の蔵の前へ進む');
      if (!F.ttStore) {
        F.ttStore = [tawara(rt.world, S.x, S.z, 0.4, 6, { solid: false }), tawara(rt.world, S.x + 2.2, S.z + 1, 0.2, 5, { solid: false })];
        for (const m of F.ttStore) rt.scene.add(m);
      }
      if (F.hachi && !F.hachi.routed) placeGroup(rt, F.hachi, S.x - 6, S.z - 2);
      k15Squad(rt, S.x + 4, S.z + 4);
    }, 'その夜', '飢えた城兵が、米を求めて打って出た');
    // 暗転中に城道へ置く。近くの新手を隠す処理で、柵の外の山腹へ移さない。
    const g = enemyGroup(rt, { noGuard: true, fixed: true, name: '米を求める城兵', faction: 'mori', anchor: { x: G.x, z: FZ - 12 }, facing: 0, width: 5, aggro: 20, morale: 60 },
      dress([{ type: 'samurai', n: 1, o: { name: '城兵の組頭', flag: 'mori', flagScale: 0.6 } }, { type: 'ashigaru', n: 9 }], K.HUNGRY));
    // 米俵だけを狙う者：本人を相手にせず、俵を抱えて城へ戻ろうとする
    const thieves = enemyGroup(rt, { noGuard: true, fixed: true, name: '米俵を狙う城兵', faction: 'mori', anchor: { x: G.x - 2, z: FZ - 15 }, facing: 0, width: 4, aggro: 0, morale: 30 },
      dress([{ type: 'ashigaru', n: 4 }], K.HUNGRY));
    K.hungryLook?.(g); K.hungryLook?.(thieves);
    if (K1219HPOP) g.popOk = thieves.popOk = true;
    // 動きが遅く、疲れ、士気が低い。それでも必死
    campWear(g, 80, 60); campWear(thieves, 80, 30); g.noRout = true;
    const N0 = k15Live(g);
    let stolen = 0, g2 = null;
    F.k15fight = true;
    rt.after(2, () => {
      if (stop()) return;
      rt.army.play?.('eshout', g.center(), 0.6);
      rt.say('足軽', '坂から城兵じゃ！　兵糧の俵へ向かうぞ！', 3.5);
      g.fixed = false; g.order = 'path'; g.formation = 'column'; g.colW = 2; g.roadColumn = true; g.followColumnRoad = true;
      g.path = [[G.x, FZ - 6], [G.x + 6, FZ + 10], [S.x, S.z - 2]]; g.pathIdx = 0;
      g.onArrive = () => {
        g.onArrive = null;
        // 夜襲を終えた後や、寄せ手が崩れた後の到着で攻撃を再開しない。
        if (stop() || rt.over || F.k15at?.id !== 'hg-store' || !k15Live(g)) return;
        k15Charge(rt, g, S);
        // 兵糧の持ち場を襲う。本人を追って俵から遠くへ離れない。
        g.focus = null; g.path = null; g.pathIdx = 0;
      };
      thieves.fixed = false; thieves.order = 'path'; thieves.formation = 'column'; thieves.colW = 2; thieves.roadColumn = true; thieves.followColumnRoad = true; thieves.arriveNoncombat = true;
      thieves.path = [[G.x - 2, FZ - 6], [G.x + 4, FZ + 10], [S.x + 1, S.z]]; thieves.pathIdx = 0;
      thieves.onArrive = () => {
        thieves.onArrive = null;
        if (stop() || rt.over || F.k15at?.id !== 'hg-store' || !k15Live(thieves)) return;
        for (const u of thieves.units) if (alive(u) && !u.fleeing && !u.noTarget) holdBale(u);
        sfx('thud', 0.4);
        rt.say('足軽', '俵を抱えて逃げる気じゃ！', 3);
        thieves.order = 'path'; thieves.path = [[G.x + 4, FZ + 8], [G.x, FZ - 6], [G.x, FZ - 22]]; thieves.pathIdx = 0;
        rt.marker('k15foe2', centerOf(thieves), '米俵を抱えた城兵', { red: true, group: thieves });
        thieves.onArrive = () => {
          thieves.onArrive = null;
          if (stop() || rt.over || F.k15at?.id !== 'hg-store' || !k15Live(thieves)) return;
          // 敗走や離脱へ移った者を、遅れた到着通知で補給成功に数えない。
          for (const u of thieves.units) if (alive(u) && !u.fleeing && !u.noTarget) { stolen++; dropBale(u); rt.army.despawn(u); }
          rt.unmark('k15foe2');
          if (stolen) { F.ttLeak = (F.ttLeak || 0) + 1; rt.say('組頭', `${stolen > 2 ? '幾俵も' : '俵を'}持って行かれた……`, 3.5); }
        };
      };
      rt.marker('k15foe', centerOf(g), '米を求める城兵', { red: true, group: g });
      rt.obj('main', '柵の口の兵糧を守れ', 'main', true);
      // 行き先は兵糧の俵（追って山へ登らせない。bot もここへ戻る）
      F.k15at = { id: 'hg-store', at: () => S, r: 8, t0: rt.t, fight: true };
      rt.marker('k15', () => S, '兵糧の俵', { h: 3, guideAlways: true });
      // 11/18 クラウド（見回り「相手少なく退屈」）：「まだ出てくるのか」の通り、少し遅れて二の手が東の坂から出る。
      //   俵へ寄せるだけで本人を山へ誘わない。撃退の判定は一の手のまま、終わりで一緒に城へ引かせる。
      rt.after(8, () => {
        if (stop() || rt.over || F.k15at?.id !== 'hg-store') return;
        g2 = enemyGroup(rt, { noGuard: true, fixed: true, name: '続いて打って出た城兵', faction: 'mori', anchor: { x: G.x + 6, z: FZ - 14 }, facing: 0, width: 4, aggro: 18, morale: 50 },
          dress([{ type: 'ashigaru', n: K1219MORE ? 11 : 7 }], K.HUNGRY));
        K.hungryLook?.(g2); campWear(g2, 85, 50); g2.noRout = true;
        if (K1219HPOP) g2.popOk = true;
        g2.fixed = false; g2.order = 'path'; g2.formation = 'column'; g2.colW = 2; g2.roadColumn = true; g2.followColumnRoad = true;
        g2.path = [[G.x + 8, FZ - 6], [G.x + 12, FZ + 10], [S.x + 3, S.z - 1]]; g2.pathIdx = 0;
        g2.onArrive = () => {
          g2.onArrive = null;
          if (stop() || rt.over || F.k15at?.id !== 'hg-store' || !k15Live(g2)) return;
          k15Charge(rt, g2, S); g2.focus = null; g2.path = null; g2.pathIdx = 0;
        };
        rt.army.play?.('eshout', g2.center(), 0.5);
      }, true);
      rt.after(9, () => { if (!stop()) rt.say('足軽', 'まだ出てくるのか……', 3); }, true);
      // 守った刻も写しへ入れる。途中再開で閉包の刻だけ先へ残さない。
      const check = { t0: rt.t, k0: rt.stats?.kills || 0, held: 0, lastT: rt.t, next: rt.t + 0.5, last: rt.t, tick: null, store: F.k15at };
      const tick = () => {
        if (stop() || rt.over) return;
        const left = k15Live(g), el = rt.t - check.t0;
        const me = rt.player.u;
        // 11/18 クラウド持ち主（bot の数え：一の手は城の道を西へ大回りし、二の手は坂の上で百秒止まり、俵の本人へ一人も来なかった）：
        //   一の手は二十秒、二の手は（出て）二十秒で道を捨てて俵へ寄せる。
        // 11/19 クラウド持ち主（中学生の bot 431秒：俵に着いても城兵は坂の上で、6秒なにも起きない）：
        //   本人が俵の前（十m 内）に着いたら、二十秒待たずに一の手を俵へ寄せ、二の手も出て三秒で寄せる
        const atStore = Math.hypot(me.pos.x - S.x, me.pos.z - S.z) <= 10;
        if ((el > 20 || atStore && el > 3) && g.onArrive) {
          if (el <= 20 && !check.called) { check.called = true; rt.say('組頭', '来るぞ！　俵の前で槍を揃えよ', 3); }
          g.onArrive(g);
        }
        if ((el > 28 || atStore && el > 11) && g2?.onArrive) g2.onArrive(g2);
        const guarding = repelled(rt, 0, 0, S) && Math.hypot(me.pos.x - S.x, me.pos.z - S.z) <= 26;
        if (Math.hypot(me.pos.x - S.x, me.pos.z - S.z) <= 26) check.came = true;
        let contact = false;
        for (const u of g.units) {
          if (!alive(u) || u.fleeing || u.noTarget) continue;
          if (Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) <= 18) contact = true;
        }
        if (!guarding) check.held = 0; else if (contact) check.held += Math.max(0, rt.t - check.lastT);
        check.lastT = rt.t;
        // 俵を抱えた者の帰還は待つ。荷を取れず道に残った者だけで、撃退後も待ち続けない。
        let carrying = false;
        for (const u of thieves.units) if (alive(u) && !u.fleeing && !u.noTarget && u.ttBale) carrying = true;
        // 護衛を半ばまで押し返した条件は、下の撃退判定とそろえる。
        // 三〜五人が道に残った時も、俵を持つ者がいなければ荷の決着を待ち続けない。
        // 11/18 クラウド持ち主（act bot 7回のうち5回が上限110秒で終わり「兵糧を守った」が出ない）：
        //   二の手（7人）も同じ俵へ寄せるのに、撃退は一の手だけで数えていた。二つの手を合わせて半ばが倒れれば押し返した事にする。
        const both = left + (g2 ? k15Live(g2) : 0), N = N0 + (g2 ? g2.units.length : 0);
        const repulsed = left <= 2 && both <= 4 || el > 50 && both <= Math.ceil(N / 2) || check.held >= 75;
        const thievesDone = k15Live(thieves) === 0 || el > 70 && repulsed && !carrying;
        // 斬り尽くすまで待たない。半ばが倒れて一分余り、本人が兵糧の所を守っていれば、残りは城へ引く。
        // 詰まらない決まり：三分近く経てば、本人が生きている限り城兵は力尽きて引く（倒しきるのを条件にしない）
        // 寄せた城兵が一人も残らなければ、本人が俵から離れていても守り切った事にする（追って戻る間を待たない）。
        const defended = thievesDone && (guarding && repulsed || both === 0 && el > 20);
        // 11/18 クラウド持ち主（act bot 560秒・この段だけで165秒＝4〜7分を越えた）：上限を170→110秒、押し返しの見なしを75→60秒・俵の決着を90→70秒に縮めた
        // 12/11 クラウド（kaito_play_1211 の17）：本人が一度も兵糧の二十六歩内へ来ず討ってもいないのに、百十秒で夜襲を済ませない（?k1211tt=0 で前）
        if (defended || el > 110 && (/[?&]k1211tt=0(&|$)/.test(globalThis.location?.search || '') || check.came || (rt.stats?.kills || 0) > check.k0)) {
          F.ttStoreCheck = null;
          F.k15at = null;
          // 夜襲を終えた後に、古い到着処理で俵を拾ったり損失を知らせたりしない。
          g.onArrive = thieves.onArrive = null;
          if (g2) { g2.onArrive = null; k15Rout(rt, g2, K.CASTLE); }
          F.ttNightFoes = [g, thieves, g2];
          k15Rout(rt, g, K.CASTLE); k15Rout(rt, thieves, K.CASTLE);
          for (const u of thieves.units) dropBale(u);
          rt.unmark('k15foe'); rt.unmark('k15foe2'); rt.unmark('k15'); F.k15fight = false;
          starve(rt, walls, 4); lowerFlags(0.1);
          // 城兵が力尽きる時間上限は、本人が守り抜いた証にはしない。
          if (defended) rt.award((t) => t.side.push(stolen ? '兵糧庫を守った（幾俵か奪われた）' : '兵糧を一俵も渡さなかった'), '兵糧を守った');
          rt.say('組頭', '……もう城に、打って出る力は残っておらぬ', 4);
          rt.after(4.5, dawn, true);
          return;
        }
      };
      check.tick = tick; F.ttStoreCheck = check;
      tick();
    }, true);
  }
  // 明け方：武器を持たない使者が、白い布を掲げて下りる。使者を本陣へ通す
  function dawn() {
    if (stop()) return;
    ceasefire(rt);
    k15Fade(rt, () => {
      applyLook(rt, DAWN); rt.world.lookDark = false;
      if (F.farFires) F.farFires.visible = false;
      // 12/05 クラウド 鳥取の持ち主（歴史好き bot --mobile 450秒★★「まわりの七人のうち三人が棒立ち＝米を求める城兵」）：
      //   その夜に寄せて城へ引いた城兵が、明け方の停戦で柵の前に槍を下ろして立ち尽くしていた。暗転の内に城へ帰す（朝には居ない）
      for (const q of F.ttNightFoes || []) for (const u of q?.units || []) if (u.alive && !u.gone) rt.army.despawn(u);
      F.ttNightFoes = null;
      moveOrAsk(rt, G.x + 4, FZ + 12, Math.PI, '柵の前へ進む');
    }, '明け方', '城の坂を、白い布を掲げた使者が下りて来る');
    // 12/05 クラウド 鳥取の持ち主（歴史好き bot 3本とも「名のある武将なのに顔も装束も並の侍と同じ：吉川の使者」）：
    //   使者は名の残らない城方の侍。武将（busho）の姿でなく侍の姿で、白い布を掲げて下りる。
    const man = evPerson(rt, 1, '吉川の使者', { x: G.x, z: FZ - 18 }, 0,
      // 12/19 クラウド 鳥取の持ち主（act bot --mobile 0859-2 の559秒：使者が城の坂 (10,-14) でなく西の端 (-125,-15) に出て、柵の口まで百三十m 歩いた）：
      //   共通の spawn_hide.js が戦の途中に出た使者を新手とみて端へ移していた。筋書きの人なので出た所に置く（popOk・?k1219evp=0 で前）
      { calm: true, type: 'samurai', g: { noGuard: true, arriveNoncombat: true, noRout: true, fixed: false, ...EVP,
        formation: 'column', colW: 1, roadColumn: true, followColumnRoad: true } });
    // 迎える官兵衛も同じ暗転中に置く。後から別の場所へ隠されると、
    // 本人の行き先と使者の到着先が離れ、双方が着いても交渉が始まらない。
    const camp = { x: G.x + 6, z: FZ + 28 };   // 11/18 クラウド持ち主：口から本陣の官兵衛まで32→26m（使者の歩きを詰める）
    const kan = evPerson(rt, 0, '黒田官兵衛', camp, Math.PI,
      { calm: true, g: { noGuard: true, noRout: true, ...EVP } });
    const meeting = { x: G.x, z: FZ + 2 };
    // 本人だけ先に着いても、遠い使者の書状や返答を受け取ったことにしない。
    const envoyNear = (at, radius) => man.units.some((u) => u.alive && !u.gone && !u.dying &&
      !u.downed && !u.woundOut && !u.rearWound && u.hp > 0 &&
      Math.hypot(u.pos.x - at.x, u.pos.z - at.z) <= radius);
    whiteCloth(man.units[0]);
    // 11/18 クラウド持ち主 07:50：白い布の使者を本人の槍が突けて、手傷で退いていた（act bot の数え「吉川の使者」を本人が討つ）。
    //   手傷で退いた使者は envoyNear に数えられず、迎える段が止まる元にもなる。使者は刃を受けない（本陣の幕の内と同じ扱い）。
    for (const u of man.units) u.campProtected = true;
    F.ttDawn = { t: rt.t, closed: false, finish: () => {
      rt.unmark('k15');
      rt.award((t) => t.side.push('城の使者を本陣へ通した'), '城の使者を本陣へ通した');
      evRemove(rt, man); evRemove(rt, kan); done();
    } };
    man.order = 'path'; man.path = [[G.x, FZ - 4], [meeting.x, meeting.z]]; man.pathIdx = 0; man.noAI = false;
    // 11/18 クラウド持ち主 09:00：使者の段が41〜59秒（通しが7分を越える元の一つ）。坂を下る歩みを並の歩きの速い方へ（走らせない）
    man.speed = Math.max(man.speed || 0, 2.0);
    rt.after(2, () => { if (!stop()) rt.say('組頭', '槍を下ろせ。白い布じゃ。誰も手を出すな', 4); }, true);
    // 使者が口の手前で足を止めても、本人が迎えに行って書状を受け取れる。
    // 空の集合地点で、一人の歩みだけを無期限に待たせない。
    // 11/18 クラウド持ち主（act bot：459〜463秒にピン「吉川の使者」が城の坂の歩けない所に立った）：
    //   使者が坂の上にいる間は柵の口にピンを立てて待たせ、口の近く（16m 内）まで下りてから使者へ移す。
    // 11/18 クラウド持ち主 04:40（act bot 695秒の回：この段が417→618秒と二百秒続き、ピン「吉川の使者」が三度歩けない所に立った）：
    //   使者が歩けない所（柵・俵の際）にいる時はピンを柵の口に残す。本人が口で待って十秒経てば使者を本人へまっすぐ歩かせ、
    //   二十秒経てば二十五m 内の使者を迎えた事にする（K175）。
    // 11/19 クラウド持ち主 04:20（写真⑥ 352秒：本人が口で待つ間、ピン「吉川の使者」が本人の頭の真上に立ち、本人の体が隠れた）：
    //   本人が口（印の四m 内）に着いて使者がまだ遠い間は、ピンを使者が下りて来る側（口の外の道・四m 先）へ出す
    const ahead = { x: G.x, z: FZ - 2 };
    let waitT = null;
    const welcome = () => {
      if (!envoyNear(meeting, 16)) {
        const me = rt.player.u.pos;
        const d = Math.hypot(me.x - meeting.x, me.z - meeting.z);
        // 一度出したら、本人が口から八m 離れるまで戻さない（ピンが二つの点を行き来しない）
        if (d < 4 && rt.world.walkable(ahead.x, ahead.z)) man.ttAhead = true; else if (d > 8) man.ttAhead = false;
        // 1/02 13 UTC クラウド 鳥取の持ち主（act bot 1255 の541秒★★：使者が坂の上百四十m にいる間に本人が口へ着き、十二秒の戻しまで何も見えなかった）：
        //   口で三秒待っても使者が遠ければ、印を坂を下る使者（歩ける所にいる時だけ）へ移し、本人が迎えに出られるようにする（?k0102env3=0 で前）
        if (K0102ENV3 && waitT != null && rt.t - waitT > 3) {
          const c = man.center();
          if (c && rt.world.walkable(c.x, c.z)) return c;
        }
        return man.ttAhead ? ahead : meeting;
      }
      const c = man.center();
      return c && rt.world.walkable(c.x, c.z) ? c : meeting;
    };
    const envoyMet = () => {
      const me = rt.player.u.pos;
      if (envoyNear(me, 10)) return true;
      if (Math.hypot(me.x - meeting.x, me.z - meeting.z) > 12 && !envoyNear(me, 14)) { waitT = null; return false; }
      if (waitT == null) waitT = rt.t;
      const w = rt.t - waitT;
      const takeW = K1219ENV ? 6 : 20, unW = K1219ENV ? 12 : 30;   // 12/19 05 UTC：受け取り二十→六秒・戻し三十→十二秒
      // 12/19 クラウド 鳥取の持ち主（act bot --mobile 0347・0353・0404 の三本★★：印「吉川の使者」の口に着いて六秒なにも起きない）：
      //   口で待つ本人には二秒で組頭が使者を呼び、使者が本人へ歩く（十秒待たせない・?k1219env=0 で前）
      // 1/02 11 UTC クラウド 鳥取の持ち主（act bot --mobile 1104・1104-3 の二本★★：同じ「口に着いて六秒なにも起きない」が 444・452 秒に残った）：
      //   呼ぶのが一度きりで、先に口へ来て離れた本人が戻って待つ二度目は、台詞も使者の歩きも無いまま受け取りの六秒を待った。
      //   待ち始めごとに一度呼び、使者を今の本人の所へ歩かせ直す（二度目は別の言葉・?k0102env=0 で前）
      if (w > (K1219ENV ? 2 : 10) && (!man.ttCall || K0102ENV && man.ttCallW !== waitT)) {
        const again = !!man.ttCall;
        man.ttCall = true; man.ttCallW = waitT;
        rt.say('組頭', again ? '使者殿、この口じゃ。こちらへ参られよ' : '使者殿、こちらへ。誰も手は出さぬ', 3);
        man.order = 'path'; man.path = [[me.x, me.z]]; man.pathIdx = 0; man.noAI = false; man.noRun = false;
        man.speed = Math.max(man.speed || 0, 2.4);
      }
      // 使者が坂や柵に詰まって呼び直しても来られない時は、口の外の歩ける道へ戻す。
      // 本人が迎えに来て待った場合だけで、書状の受け取りは使者が近づくまで待つ。
      if (w > unW && !man.ttUnstuck && !envoyNear(me, 25) && rt.world.walkable(ahead.x, ahead.z)) {
        man.ttUnstuck = true;
        placeGroup(rt, man, ahead.x, ahead.z);
        man.order = 'path'; man.path = [[meeting.x, meeting.z]]; man.pathIdx = 0;
      }
      return w > takeW && envoyNear(me, 25);
    };
    // 動く使者の印が柵の反対側に移っても、口で待つ本人から迎えの判定を続ける。
    // 印の近くでしか判定しないと、使者が柵に詰まった際の呼び戻しも動かない。
    const watchEnvoy = () => {
      if (stop() || rt.over || F.ttGo?.id !== 'hg-envoy') { F.ttEnvoyWatch = null; return; }
      const me = rt.player.u.pos;
      if (Math.hypot(me.x - meeting.x, me.z - meeting.z) <= 12 && envoyMet()) {
        F.ttEnvoyWatch = null;
        F.k15at = null;
        rt.unmark('k15');
        F.ttGo.go(rt);
        return;
      }
    };
    k15Go(rt, 'hg-envoy', welcome, 7, '柵の口で、城の使者を迎えよ', '吉川の使者', () => {
      // 1/02 13 UTC クラウド 鳥取の持ち主（act bot --mobile 1240・1241・1248×2 の四本とも★★「吉川の使者」に着いて六秒なにも起きない・498〜536秒）：
      //   着いた後の二つの台詞は字幕の無い戦では声の無い者の言葉として落ち、使者が本陣へ歩き出して札が替わるまで五秒半なにも見えなかった。
      //   二つ目の台詞を一秒半に寄せ、使者が歩き出す・札が『使者を本陣へ通せ』に替わるのを着いて二秒半の内にする（?k0102env2=0 で前）
      k15Scenes(rt, [
        [1, () => rt.say('吉川の使者', '吉川式部少輔より、羽柴筑前守様へ。書状にござる', 4.5)],
        [K0102ENV2 ? 1.5 : 4.5, () => rt.say('組頭', '本陣へお通しする。わしらが供をするぞ', 4)],
      ], talks, stop);
    }, { canArrive: envoyMet });
    F.ttEnvoyWatch = watchEnvoy;
    // 本陣の口で官兵衛が迎える。経家は、自分の命と引き換えに城の者を助けよと譲らない（『石見吉川家文書』の筋）
    function talks() {
      if (stop()) return;
      // 柵の外で迎えた場合も、開いた口を通ってから本陣へ向かう。
      man.order = 'path'; man.path = [[G.x, FZ + 2], [G.x + 2, FZ + 10], [camp.x, camp.z]]; man.pathIdx = 0; man.noAI = false;
      k15Go(rt, 'hg-kanbei', camp, 12, '使者を本陣へ通せ', '本陣', () => {
        k15Scenes(rt, [
          [0.5, () => rt.say('吉川の使者', '城将らが腹を切ります。どうか城の者はお助けを', 5)],
          [5, () => rt.say('黒田官兵衛', '式部少輔殿は毛利の客将ゆえ、腹を切らずともよい。殿の仰せじゃ', 5)],
          [5, () => rt.say('吉川の使者', '……式部少輔様は、城を預かる責めを負うお覚悟です', 5)],
          [5, () => { rt.banner('経家の申し入れ', '自分の命と引き換えに、城の者を助けよと'); rt.say('黒田官兵衛', '……義士じゃな。殿にそう申し上げる', 4); }],
          [4.5, () => { rt.award((t) => t.side.push('城の使者を本陣へ通した'), '城の使者を本陣へ通した'); evRemove(rt, man); evRemove(rt, kan); }],
        ], done, stop);
      }, { limit: 40, canArrive: () => {
        if (envoyNear(camp, 6)) return true;
        // 11/18 K358：使者が本陣の手前（7m ほど）で幕・俵に詰まり、着いた判定に入らず act bot が十五分止まった。
        // 11/18 クラウド持ち主（見回り k365-cloud-09：印「本陣」に着いても6秒なにも起きない）：
        //   本人が先に着いたら、官兵衛がすぐ使者を呼び、使者は歩みを速める。八秒経てば近く（20m 内）の使者を着いた事にする。
        if (rt.flags.ttKanbeiT == null) {
          rt.flags.ttKanbeiT = rt.t;
          rt.say('黒田官兵衛', '使者殿を本陣へお通しせよ', 3.5);
          man.noRun = false; man.speed = Math.max(man.speed || 0, 2.4);
        }
        // 11/18 クラウド持ち主（act bot：本陣に着いて6秒なにも起きない）：四秒で官兵衛が迎えに出て、二十五m 内の使者を着いた事にする。
        //   使者が遠くで詰まっても、十二秒で本陣の話へ進める（K175）。
        const w = rt.t - rt.flags.ttKanbeiT;
        if (w > 2.5 && !rt.flags.ttKanbeiSaid) { rt.flags.ttKanbeiSaid = true; rt.say('黒田官兵衛', '経家殿の使いか。よう参られた', 3); }
        // 11/18 クラウド持ち主 03:58（act bot 469秒：本陣の印に着いて6秒なにも起きない）：本人が本陣の脇を通った時に呼びの台詞が先に済み、
        //   着いてから十二秒の待ちに入っていた。遠い使者を待つのは八秒までに縮める
        // 11/18 クラウド持ち主 04:50（act bot 0437 の回：457秒に本陣の印で6秒なにも起きない＝r12m で呼びの台詞が先に出て、10m に入ってから八秒待った）：
        //   待ちを五秒までに縮め、本陣の話（0.5秒で使者の台詞）が着いて6秒内に必ず始まるようにする
        // 遠くで道に詰まった使者の声が本陣から聞こえないよう、
        // 本人が本陣で待った時だけ、使者を歩ける本陣の口へ戻す。
        if (w > 5 && !envoyNear(camp, 25) && !man.ttCampUnstuck) {
          const at = rt.world.walkable(camp.x, camp.z) ? camp :
            rt.world.walkable(G.x + 2, FZ + 10) ? { x: G.x + 2, z: FZ + 10 } : null;
          if (at) { man.ttCampUnstuck = true; placeGroup(rt, man, at.x, at.z); }
        }
        return envoyNear(camp, 25) && w > 2.5;
      } });
    }
  }
}
