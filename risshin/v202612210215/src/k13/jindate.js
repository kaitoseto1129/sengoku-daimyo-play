// ======================================================================
// 道明寺の陣立ての厚みと流れ（kaito 11/8 docs/toku15_plan_1108.md の 13・docs/army_depth_spec_1108.md）
//   大和口の徳川方（三万四千）は国分の隘路に縦に連なり、伊達の本隊が後ろから着く。
//   又兵衛が果てると、すぐに使番「真田隊、来ます！」。西の遠くに赤い旗の大軍（真田・毛利）が土煙を上げて寄せ、
//   ④の誉田では伊達勢と鉄砲を撃ち合う（伊達の騎馬鉄砲も出る）。伊達は押し戻され、徳川も大きく損じる（圧勝にしない）。
//   ⑤では真田の騎馬が殿を斬り払い、豊臣方は大坂へ退く。徳川は疲れて追わない。
// 軽い大軍（addDistantArmy。兵力の数に入れない・本物に替えない）と、本物の騎馬を少し。
// 入れ方：setup の終わりで install(rt, def)。update の頭で tick(rt, dt)。
// ======================================================================
import { flagTexture } from '../textures.js';
import { wideOf } from '../field_wide.js';
const WD = wideOf('k13_domyoji');   // K834 共通の倍（field_wide.js）
import { isTouch } from '../touch.js';
import { allyGroup, enemyGroup } from '../bhelp.js';
import * as kerai from '../k12/kerai.js';

const WEST = -Math.PI / 2, EAST = Math.PI / 2;
const n = (a, b) => (isTouch ? a : b);
const HONDA = { x: -116 * WD, z: 26 * WD };
// 11/18 クラウド kaito2：得物は u.type で見る（u.weapon は兵に無く、射撃戦を一度も数えていなかった）。
// 弾切れや脇差への持替えは、射線が通っていても射撃戦に数えない。
const ranged = (u) => !u.mounted && !u.sidearm &&
  (u.type === 'gun' ? (u.gunAmmo ?? 20) > 0 : u.type === 'bow' && (u.arrowAmmo ?? 24) > 0);

function lossForce(def) { return (r) => { const o = def._force0(r); o.a = Math.max(0, o.a - Math.round(r.flags._loss13 || 0)); return o; }; }
export function install(rt, def) {
  const W = rt.world, F = rt.flags;
  const mk = (o) => { try { return W.addDistantArmy ? W.addDistantArmy({ host: false, farFill: true, kind: 'mixed', ...o, flagTex: flagTexture(o.flag) }) : null; } catch (e) { return null; } };
  const M = {
    // 国分の隘路の後続・水野の二の備は、陣立ての表（k13/depth.js・army_depth.js）が置く
  };
  // 負けを大きく見せる（徳川も大損害。兵の数の棒が大きく減る）。def.force は一度だけ包む
  if (!def._force0) def._force0 = def.force;
  def.force = lossForce(def);   // 包みは外で作る（ここで作ると包みが世界（→戦）を抱え、閉じた戦が残った。11/17 記憶の測り）
  F._loss13 = 0;
  F._jin13 = { M, i: -9, def, mk };
  return F._jin13;
}

export function tick(rt, dt) {
  const F = rt.flags, st = F._jin13;
  if (!st) return;
  const D = F.dp, i = D && D.on ? D.i : (F.begun ? -1 : -2);
  const M = st.M;
  if (F.ending) {
    if (!st.end) {
      st.end = true;
      try { M.sana?.follow(null); M.sana?.moveTo(-250, 40, 50); M.mori?.moveTo(-250, -10, 50); M.dateH?.halt(); } catch (e) { /* 無くても進む */ }
    }
    return;
  }
  // 終戦後は護衛の迎撃・前進も止め、勝ちの下知で止めた追撃を再開しない。
  kerai.tick(rt, dt, {
    keepHold: (g) => g === F.tadateru || g === F.masamune,
    // 揃い撃ちの音と士気の減少だけを足す処理は使わない。
    // 装填・射線・実弾を扱う通常の射撃と、待ち伏せの発砲に任せる。
  });
  // 本物の片倉隊が待ち伏せで押し戻された時、後ろの伊達勢も退く。
  // 段の始まりからの時刻だけでは、射撃を待っている間にも退いてしまう。
  if (!st.datePushed && F.pushedUntil > rt.t) {
    st.datePushed = true;
    try { M.dateH?.retreat(16, 10); } catch (e) { /* 無くても進む */ }
  }
  // 又兵衛が果てた直後：使番「真田隊、来ます！」。西の遠くに真田・毛利の大軍
  if (F.matabei && !st.sanadaCall) {
    st.sanadaCall = true;
    rt.after(5.5, () => {
      if (F.ending) return;
      rt.say('使番', '真田隊、来ます！　誉田の西に赤い旗と土煙！', 3.2);
      M.sana = st.mk({ x: -232 * WD, z: 44 * WD, w: 40, d: 14, count: n(150, 260), facing: EAST, team: 1, armor: 0x8e1f16, flag: 'sanada', seed: 13203 });
      M.mori = st.mk({ x: -232 * WD, z: -14 * WD, w: 36, d: 12, count: n(120, 200), facing: EAST, team: 1, armor: 0x2e2a26, flag: 'toyotomi', seed: 13204 });
      try { M.sana?.moveTo(-196, 46, 70); M.mori?.moveTo(-200, -6, 70); } catch (e) { /* 無くても進む */ }
    });
  }
  // 伊達の本隊が後ろに着く（片倉の鉄砲が先、政宗の旗本の後ろに大勢）
  // 軽い軍勢を作れない環境でも、毎コマ同じ生成を繰り返さない。
  if (F.date && !st.dateTried) {
    st.dateTried = true;
    M.dateH = st.mk({ x: 70 * WD, z: -30 * WD, w: 34, d: 12, count: n(120, 200), facing: WEST, armor: 0x24221f, flag: 'date', seed: 13205 });
  }
  // ④⑤の損害は、戦える両軍が交戦距離に入った時だけ数える。
  // 到着待ちや豊臣勢が退いた後まで、段の時刻だけで兵数を減らさない。
  if (i >= 5 && F._loss13 < 4200) {
    // 射線と近敵の総当たりは半秒ごと。段が替わったら前の交戦を引き継がない。
    if (st.lossStage !== i || rt.t >= (st.lossScanAt || 0)) {
      st.lossStage = i; st.lossScanAt = rt.t + 0.5;
      const active = (u) => u.alive && !u.fleeing && !u.gone && !u.woundOut &&
        !u.rearWound && !u.downed && !u.noTarget && !u.isStruct;
      st.fighting = D.cur.groups.some((g) => !g.routed && g.order !== 'retreat' &&
        g.order !== 'flee' && g.units.some((u) => active(u) &&
          rt.army.nearestEnemy(u, 42, (v) => active(v) &&
            (Math.hypot(u.pos.x - v.pos.x, u.pos.z - v.pos.z) <= 6 ||
              (ranged(u) && rt.army.coverBetween(u.pos, v.pos, u.team) > 0 && !rt.army.shotBlocked(u, v.pos) &&
                !rt.army.allyInLine(u, v, Math.hypot(u.pos.x - v.pos.x, u.pos.z - v.pos.z))) ||
              (ranged(v) && rt.army.coverBetween(v.pos, u.pos, v.team) > 0 && !rt.army.shotBlocked(v, u.pos) &&
                !rt.army.allyInLine(v, u, Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z)))))));
    }
    if (st.fighting) F._loss13 = Math.min(4200, F._loss13 + dt * 32);
  }
  // 鉄砲の音と硝煙は共通の実弾発射に任せる。装填中に音だけの斉射を重ねない。
  if (i === st.i) return;
  st.i = i;
  try {
    if (i === 3) {
      // ③の間に真田・毛利の大軍がじわりと誉田へ寄る（移動もできごとにする）
      M.sana?.moveTo(-178, 44, 90); M.mori?.moveTo(-184, -2, 90);
    } else if (i === 5) {
      // ④：伊達の本隊は誉田の東へ。真田・毛利の大軍は誉田陵の西に並ぶ。伊達の騎馬鉄砲が北の脇から
      M.dateH?.moveTo(HONDA.x + 60, HONDA.z - 30, 50);
      M.sana?.moveTo(-164, 44, 40); M.mori?.moveTo(-170, 0, 40);
      // 12/12 クラウド k13_domyoji の持ち主（全アカウント最優先・重さ）：騎馬鉄砲（馬つき）と神保の手を一コマで作り 271秒 のコマが 80ms（描かず・iPhone 横の真似）。
      //   騎馬鉄砲は共通の queue で一コマ二人ずつ、神保の手は〇・二秒後の別のコマで（名の将だけ先・残りは一コマ二人ずつ）。数・並び・立つ所は同じ。?k1212k13=0 で前
      const old13 = globalThis.window?.__apx?.k1212k13 === 0 || /[?&]k1212k13=0/.test(globalThis.location?.search || '');
      const foot = (g) => { for (const u of g.units) u.horseBattle = 'foot'; };
      const C = allyGroup(rt, { ...(old13 ? {} : { queue: foot }), faction: 'tokugawa', name: '伊達の騎馬鉄砲', fixed: true, anchor: { x: HONDA.x + 40, z: HONDA.z - 30 }, facing: WEST, width: 6, aggro: 14, order: 'attack', seekRange: 60, speed: 6, noRout: true, dmgMult: 0.8 },
        // 鉄砲兵は馬で寄せ、接敵したら下馬して撃つ。共通の射撃は本人以外の馬上射撃を通さない。
        [{ type: 'gun', n: n(5, 6), o: { horse: true, flag: 'date', armor: 0x24221f } }]);
      // cavalryRole は鉄砲兵を対象にしないため、実体に下馬の役割を渡す。
      foot(C);
      C.anchor = { x: HONDA.x + 6, z: HONDA.z - 10 };
      rt.after(3, () => rt.say('伊達の侍', '騎馬鉄砲、駆けよ！　敵に寄せたら馬を降り、放て！', 2.6));
      // 神保相茂の手（水野勢に付いて誉田へ。史実では伊達の鉄砲に巻き込まれて討たれた）
      const mkJ = () => { if (rt.flags.ending || rt.over) return;
      const J = allyGroup(rt, { ...(old13 ? {} : { queue: 'rest' }), faction: 'tokugawa', name: '神保相茂の手', fixed: true, anchor: { x: HONDA.x + 30, z: HONDA.z + 22 }, facing: WEST, width: 6, aggro: 12, order: 'attack', seekRange: 40, speed: 4.2, noRout: true, dmgMult: 0.7 },
        [{ type: 'busho', n: 1, o: { name: '神保相茂', invuln: true, horse: true } }, { type: 'samurai', n: 2 }, { type: 'ashigaru', n: n(5, 7) }, { type: 'gun', n: 2 }]);
      J.anchor = { x: HONDA.x + 10, z: HONDA.z + 14 };
      // 11/21 クラウド kaito2（持ち主・K494 名場面）：伊達の鉄砲が真田へ撃ちかける中で、前にいた神保勢が巻き込まれた（通説・B）。声だけで見せる（兵の数は変えない）
      rt.after(30, () => { if (J.count && !rt.flags.ending && !rt.over) rt.say('神保の侍', '伊達の玉がこちらにも来る！　味方ぞ、撃つな！', 3); });
      };
      if (old13) mkJ(); else rt.after(0.2, mkJ);
    } else if (i === 6) {
      // ⑤：真田の騎馬が殿を斬り払う。大軍は後ろから退き始める
      // 12/12 23:35 UTC クラウド k13_domyoji の持ち主（全アカウント最優先・重さ）：_f19（描かず・iPhone 横の真似・SPAWNLOG）で 344.7秒『真田の騎馬 n3』31ms・その一コマ 61ms
      //   ＝温めは当たっても馬つき四〜五騎を一コマで作っていた。一コマ二騎ずつに分ける（b_depth の段の寄せと同じ道：数えは揃った時に足し、組み立ての間は崩さない）。数・姿・強さ・出る刻は同じ。?k1212k13=0 で前
      const C6 = D.cur, old13 = globalThis.window?.__apx?.k1212k13 === 0 || /[?&]k1212k13=0/.test(globalThis.location?.search || '');
      const E = enemyGroup(rt, { faction: 'toyotomi', name: '真田の騎馬', fixed: true, anchor: { x: HONDA.x - 60, z: HONDA.z + 10 }, facing: EAST, width: 6, aggro: 16, order: 'attack', seekRange: 50, speed: 6, noRout: true, dmgMult: 0.5, morale: 100,
        ...(old13 ? {} : { queue: 'rest', onFull: (q) => { q._dpFill = false; q._dpDone = true; if (q._dpN0 != null) C6.nTot = (C6.nTot || 0) + q.count - q._dpN0; } }) },
        [{ type: 'cavalry', n: n(4, 5), o: { flag: 'sanada', armor: 0x8e1f16 } }]);
      if (!old13 && !E._dpDone) { E._dpN0 = E.count; E._dpFill = true; }
      E.anchor = { x: HONDA.x - 4, z: HONDA.z };
      // 殿の騎馬も⑤で押し返す敵に数える。段の外に置くと、騎馬が戦っていても勝ちになる。
      D.cur.groups.push(E);
      D.cur.nTot = (D.cur.nTot || 0) + E.count;
      rt.after(25, () => { E.noRout = false; });
      M.mori?.moveTo(-226, -10, 60);
      rt.after(10, () => { try { M.sana?.moveTo(-220, 44, 60); } catch (e) { /* 無くても進む */ } });
    }
  } catch (e) { /* 軽い大軍が無くても戦は進む */ }
}
