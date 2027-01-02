// 太田城 ⑤ 12〜15分「開城」：水がまた溜まり、城は水に浮かぶ島になる。城から白旗が上がり、門が開く。
// 敵将を討つのではなく、工事と囲みで勝つ。北の土橋で開城の使者を迎える。
import { litWood } from '../lit_wood.js';
import * as THREE from 'three';
import { P, SAIKA, silenceAll, toCastleTick } from './scene_end.js';
import { troops, move, near } from '../toyo15/kit.js';
import { blockLook } from '../fujin_place.js';
import { HASHIBA } from './scene.js';
import { sfx } from '../audio.js';
import { poleHeld } from '../props.js';

export default {
  goal: '北の土橋で、城の使者を迎えよ',
  pin: { ...P.bridge, label: '北の土橋' },
  enter(rt, F) {
    const W = rt.world;
    // やり直し前の予約や使者で、新しい開城の段が先に終わらないようにする。
    const run = F.kaijoRun = {};
    F.envoy = null;
    silenceAll(rt);
    move(F.friends, { x: P.bridge.x - 6, z: P.bridge.z - 8 }, true);
    F.friends.onArrive = holdAtBridge;
    // 11/18 クラウド 紀州の持ち主（⑥ 470秒の写真「北の土橋で使者を迎えるのに、周りは人夫と三人の護衛だけ」）：
    //   ④の斬り合いで護衛は数人に減る。堤の後詰（幟の林つき）を土橋の東の堤の上へ、味方の新手を西の堤の上へ寄せ、
    //   城を向いて並ばせる（台詞の「堤の上は見渡す限り味方の旗」を絵にする）。新しい兵は足さない
    //   幟は元の田の物を隠し、寄せ先の堤の上に立て直す（幟だけ田に残らない。本数は同じ）
    const line = (g, q, nob) => {
      if (!g || !g.units.some((u) => u.alive && !u.gone)) return;
      const f = Math.atan2(-q.x, -q.z);   // 城（0,0）を向く
      move(g, q); g.facing = f; g.formation = 'yari'; g.anchor = { x: q.x, z: q.z };
      // 前の持ち場の到着処理を残さず、土橋に着いたら歩みを止める。
      g.onArrive = holdLineAtBridge;
      if (!nob) return;
      for (const nb of g._nobs || []) { nb.visible = false; if (nb.parent) nb.parent.remove(nb); }
      g._nobs = [];
      try { blockLook(rt, g, { x: q.x, z: q.z, facing: f, flag: HASHIBA.flag, ranks: 4, nobori: true, side: 0 }); } catch (e) { /* 幟が立てられない時は兵だけ */ }
    };
    line(F.otaGozume, { x: P.bridge.x + 12, z: P.bridge.z - 6 }, true);
    // 堤の上で働いた人夫の組も土橋の西の堤へ寄せて見届けさせる（築いた堤の上から開城を見る）
    let k = 0;
    for (const g of rt.army.groups || []) if (g.team === 0 && (g.name === '味方の新手' || g.name === '築堤の人夫') && k < 4) { line(g, { x: P.bridge.x - 12 - k * 7, z: P.bridge.z - 7 + k * 2.5 }, false); k++; }
    rt.say('羽柴秀長', '水が城の縁まで上がった。もう打って出る力は無い', 3.5);
    rt.after(4, () => rt.say('使番', '城の中では兵糧も水に浸かり、雑賀の衆が言い争っております', 4));
    // 11/17 K355（センゴク権兵衛2・4巻）：秀吉の戦は数で押して見せしめにする物量戦。紀州の結末は皆殺しでなく和睦で収めた
    // 11/29 07:10 クラウド 紀州の持ち主（K582 関所の止まり3・全部この段）：白旗16秒・使者28秒の待ちで、土橋に着いた本人が二十秒立ち尽くした
    //   →白旗12秒・使者17秒に詰め、使者が門で動かない時の保険も25秒→12秒。土橋の迎えは堤の上（三十六m）からでも見届けたと見る
    rt.after(8, () => rt.say('足軽', '堤の上は見渡す限り味方の旗じゃ……城の者は毎朝これを見ておったのか', 3.4));
    rt.after(12, () => {
      if (F.step !== 5 || F.kaijoRun !== run) return;
      // 白旗（城の門の楼の脇に一本）
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6, 5), litWood({ color: 0x5a4632 }));
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.6), new THREE.MeshLambertMaterial({ color: 0xf2efe6, side: THREE.DoubleSide }));
      const y = W.heightAt(6, -24);
      // 布は竿を軸に揺らす（布の真ん中で回すと竿から離れて宙に浮く）
      const fly = new THREE.Group(); fly.position.set(6, y + 4.6, -24); cloth.position.set(0.75, 0, 0); fly.add(cloth);
      // 12/04 F05（1.11「持ち手の無い旗と竿」）：門の脇の地に一本だけ立っていた白旗→城の兵一人が掲げて持つ（九m の内の城兵・使者が出たら使者の供が持って歩く）
      const wf = new THREE.Group(); wf.position.set(6, y, -24);
      fly.position.set(0, 4.6, 0); pole.position.set(0, 3, 0); wf.add(pole, fly);
      rt.scene.add(poleHeld(wf, 1)); F.white = fly; F.whiteStand = wf;
      for (const n of F.flags || []) n.visible = false;
      sfx('horagai', 0.6);
      rt.say('足軽', '城に白い旗が上がったぞ！', 3);
    });
    rt.after(17, () => {
      if (F.step !== 5 || F.kaijoRun !== run) return;
      F.envoy = troops(rt, false, '開城の使者', { x: 0, z: -28 }, [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 2 }], SAIKA, { aggro: 0, seek: 0 });
      F.envoy.peaceful = true; F.envoy.fire = false;
      // 11/29 クラウド 紀州の持ち主（探り：使者が門の前 (0,-28) で二十五秒足踏み → 終わりの総崩れで北へ逃げ、百七十六m 先の野の外で消えた）：
      //   ①使者の兵に遠くの味方が狙いに付いて、持ち場へ歩かなかった ②勝った時の「敵は総崩れ」（tokugawa_more.js の続きの段）に使者も入った。
      //   使者は戦わない者（civ）にして総崩れから外し、歩く間は毎コマ狙いを外す
      F.envoy.civ = true; F.envoy.keepOnWin = true;
      for (const u of F.envoy.units) { u.noTarget = true; u.invuln = true; }
      move(F.envoy, { x: 0, z: -52 }); F.envoy.marching = true; F.envoyT = rt.t;
      rt.say('使番', '門が開きます！　城の使者が談合に参りました', 3.5);
    });
  },
  tick(rt, dt, t) {
    const F = rt.flags;
    if (F.white) F.white.rotation.y = Math.sin(rt.t * 1.7) * 0.25;
    // 白旗の居場所を使者に合わせる（orphan_flags.js は居場所の九m 内の城方の兵に持たせる。使者が門を出て歩く間も供が持ったまま）
    { const hm = F.whiteStand?.userData.k2Home, e0 = F.envoy?.units.find((u) => u.alive); if (hm && e0) { hm.x = e0.pos.x; hm.z = e0.pos.z; } }
    toCastleTick(rt);
    // 使者は門から土橋へ一人ずつ歩かせる（組の持ち場の下知だけでは、近くの味方の備に構えて門の前で足踏みした）
    if (F.envoy) F.envoy.units.forEach((u, i) => {
      if (!u.alive) return;
      u.target = null; u.atk = null; u.watch = null; u.fleeing = false;
      const q = u._envoyTo || (u._envoyTo = { x: (i - 1) * 1.6, z: -52 + Math.abs(i - 1) * 0.8 });
      u.moveTo = Math.hypot(q.x - u.pos.x, q.z - u.pos.z) > 0.8 ? q : null;
    });
    return !!F.envoy && (F.envoy.units.some((u) => u.pos.z < -38) || rt.t - F.envoyT > 12) && near(rt, P.bridge, 40);
  },
  leave(rt, F) {
    // 続きの段で新しい行き先を受けた組を、開城時の到着処理で止めない。
    for (const g of rt.army.groups || []) {
      if (g.onArrive === holdAtBridge || g.onArrive === holdLineAtBridge) g.onArrive = null;
    }
    // 迎えた後も移動の下知が残ると、続きの段で使者が土橋を通り過ぎる。
    if (!F.envoy) return;
    // 12/29 K1756-105（文句表「使者を迎える✓の後も戦が続く」）：使者は開城の談合に来ただけで、城はまだ落ちていない事を一言で示す
    rt.say('羽柴秀長', '談合は始まった。じゃが血気の者はまだ打って出る。気を抜くな', 4);
    F.envoy.order = 'hold'; F.envoy.dest = null; F.envoy.marching = false;
    for (const u of F.envoy.units) { u.moveTo = null; u.target = null; u.atk = null; }
  },
  foes: () => [],
  max: Infinity,
};

function holdAtBridge(g) { g.order = 'hold'; g.dest = null; }
holdAtBridge.okGuard = true;   // scene.js guardTick：⑤で六割が着いたら構えに替えてよい印
function holdLineAtBridge(g) { g.order = 'hold'; g.dest = null; g.stay = true; }
