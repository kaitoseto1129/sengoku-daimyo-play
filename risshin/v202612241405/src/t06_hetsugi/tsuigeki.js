// ======================================================================
// 戸次川　②の段（3〜6分）：伊集院の先手に槍を入れる → 先手が退く（退くふり） → 追う
// 追うのは二つの足：A 鶴賀城の下の島津の囲みの陣（島津は陣小屋に火を掛けて退く。城の坂の囲みも解ける）
//                 B 中津留の河原の奥（釣り野伏せの口）。B に着いて少し経つと③の伏せ（本体の toStep(3)）
// 呼び方：install(rt, K)・feign(rt, K)（本体の feign から）・update(rt, K)・pin(rt)・ready(rt)。
// ======================================================================
import { hut, nobori, tawara } from '../props.js';
import { wideOf } from '../field_wide.js';
const WD = wideOf('t06_hetsugi');   // K834 共通の倍（field_wide.js）
import { sfx } from '../audio.js';
import { nm } from '../bhelp.js';

export const SIEGE = { x: 48 * WD, z: -70 * WD };   // 島津の囲みの陣（伊集院の先手の後ろ。退く道の x=20 の筋から外す）
const HK = typeof location !== 'undefined' && /[?&]k1224hut=0(&|$)/.test(location.search) ? 1 : WD;   // 12/24 囲みの陣の小屋の離れの倍（下の install）

export function install(rt) {
  const W = rt.world, F = rt.flags;
  F.s2 = { leg: 0 };
  // 囲みの陣：陣幕と小屋と島津の幟（退く時に火を掛ける）
  try {
    // 陣幕は張らない（中へ入った者が幕に囲まれて出られなかった）。小屋と幟と俵だけの野陣
    rt.scene.add(tawara(W, SIEGE.x + 2, SIEGE.z - 6, 0.4, 3));
    // 11/17 K358（写真）：追って囲みの陣の印へ着くと、小屋の壁が画面の三分の一を塞いだ。小屋は印から少し離す（西 -9→-15・東 +10→+16）
    // 12/24 17時 持ち主（写真 0242s：着いた所で燃える小屋の格子が画面の半分を塞いだ）：小屋の離れは広げる前の十六 m のままで、着いた判定（十六 m）の縁に小屋が立っていた。
    //   離れも野の倍（WD）で広げ、着いた時の本人と小屋の間を十 m 空ける。?k1224hut=0 で前
    rt.scene.add(hut(W, SIEGE.x - 15 * HK, SIEGE.z + 6 * HK, 6, 4, 0.4, { roof: 0x6a5c44 }));
    // 東の小屋は陣の奥（南）へ：囲みの陣の東の口 (59,-62) で島津の新手が小屋の壁に貼り付き20秒止まった（11/15 act bot 16回）
    rt.scene.add(hut(W, SIEGE.x + 16 * HK, SIEGE.z - 8 * HK, 6, 4, -0.3, { roof: 0x5a4c38 }));
    for (const [dx, dz] of [[-5 * WD, -5 * WD], [5 * WD, -5 * WD], [0, 6 * WD]]) rt.scene.add(nobori(W, SIEGE.x + dx, SIEGE.z + dz, 'shimazu', 5));
  } catch (e) { /* 飾り */ }
}

// 先手が背を見せる：四国の衆はまず囲みの陣まで追う（A）
export function feign(rt, K) {
  const F = rt.flags, B = F.blk, S = F.s2;
  S.leg = 1; S.tA = rt.t;
  K.go(B.ijuin, { x: 14 * WD, z: -150 * WD }, 2.0, { back: true });
  rt.unmark('go');
  rt.marker('go', SIEGE, '島津の囲みの陣');
  // 仙石は東の小屋（SIEGE.x+9）の脇を抜けず、東の外を回る（62,-64 では河原へ下る道が小屋の壁に掛かり、旗本が (60,-65) で20秒★★★94回止まった。11/13 クラウドか act bot）
  K.go(B.sen, { x: 70 * WD, z: -62 * WD }, 2.6, { charge: true });
  K.go(B.nobu, { x: 24 * WD, z: -70 * WD }, 2.6, { charge: true });
  K.go(B.sogo, { x: 44 * WD, z: -58 * WD }, 2.4, { charge: true });
  rt.say('長宗我部の侍', '押しているぞ！　島津が退く、追え、追え！', 2.6);
  rt.after(3.2, () => rt.say('仙石秀久', '逃がすな！　鶴賀の囲みを破れ！', 3));
  rt.flags.mText = '退く島津勢を追え'; rt.obj('main', '退く島津勢を追え', 'main', true);
  // 島津は囲みの陣に火を掛けて退き、城の坂の囲みも解ける（同じ時に城の下でも島津が動く）
  rt.after(5, () => {
    const W = rt.world;
    try { W.addFire(SIEGE.x - 15 * HK, SIEGE.z + 6 * HK, { size: 3.2, h: 0.3, blackSmoke: true }); W.addFire(SIEGE.x + 16 * HK, SIEGE.z - 8 * HK, { size: 2.6, h: 0.3, blackSmoke: true }); } catch (e) { /* 飾り */ }
    F.siegeC?.rout?.('B', { from: 0, hideAfter: 30 });
    rt.banner('鶴賀城の囲み、解ける', '');
    sfx('taiko', 0.7);
  });
  rt.after(9, () => rt.say('鶴賀城の城兵', '援軍じゃ！　島津が退いていくぞ！', 2.8));
}

// B：さらに中津留の河原の奥へ
function legB(rt, K) {
  const F = rt.flags, B = F.blk, S = F.s2;
  if (S.leg >= 2) return;
  S.leg = 2; S.tB = rt.t;
  K.go(B.sen, { x: 52 * WD, z: -104 * WD }, 2.8, { charge: true });
  K.go(B.nobu, { x: 6 * WD, z: -100 * WD }, 2.8, { charge: true });
  K.go(B.sogo, { x: 40 * WD, z: -98 * WD }, 2.6, { charge: true });
  rt.unmark('go');
  rt.marker('go', { x: K.RING.x, z: K.RING.z + 6 }, '中津留の河原');
  rt.say('長宗我部信親', '島津は総崩れじゃ。中津留の河原まで追い討て！', 3);
  rt.after(8, () => { if (F.step === 2) rt.say('土佐の足軽', '島津も大したことないぞ！', 2.6); });
  // 7:00 の違和感：まだ退く。振り返ると戸次川が遠い（字で罠を教えない）
  // 11/18 K306・K355（センゴク権兵衛9巻：島津の先鋒は「崩れたふり」で退き、釣り野伏の中へ誘った）：崩れ方の妙さに古参だけが気づく
  rt.after(15, () => { if (F.step === 2) rt.say('古参の足軽', '崩れ方が揃いすぎておる……旗が一本も倒れておらぬぞ', 3); });
  rt.after(22, () => { if (F.step === 2) rt.say('手勢の侍', '……川が、ずいぶん遠うなった', 3); });
  rt.after(30, () => { if (F.step === 2) rt.say('十河存保', '島津の足が速い。まだ退くか', 3); });
}

export function pin(rt, K) {
  const S = rt.flags.s2;
  // 先手に当たる前から追撃先を指すと、敵を素通りして進行が止まる。
  if (!rt.flags.feigned) {
    // 塊と本物の先手は別々に動く。塊の中心へ案内すると、追って来た先手から離れてしまう。
    const p = rt.player.u.pos;
    let nearest = null, best = Infinity;
    for (const g of rt.flags.ijBands || []) {
      if (g.routed || g.order === 'flee') continue;
      for (const u of g.units) {
      if (!u.alive || u.hp <= 0 || u.gone || u.dying || u.noTarget || u.woundOut || u.rearWound || u.fleeing) continue;
      // 壁や高低差の向こうの先手を指すと、届かない敵を追い続ける。
      if (Math.abs(u.pos.y - p.y) > 3 || rt.army.wallBetween(p, rt.player.u.team, u.pos) || rt.army.terrainBlocks(p, u.pos)) continue;
      const dx = u.pos.x - p.x, dz = u.pos.z - p.z, d = dx * dx + dz * dz;
      if (d < best) { nearest = u; best = d; }
      }
    }
    // 長引いた時も近くの先手が残れば交戦が必要。遠くの残兵だけなら持ち場へ戻す。
    const prolonged = rt.t - rt.flags.stepT > 120;
    return nearest && (!prolonged || best < 24 * 24) ? nearest.pos : K.lightPos(rt.flags.blk.ijuin);
  }
  return S && S.leg === 1 ? SIEGE : { x: K.RING.x, z: K.RING.z + 6 };
}

// 槍が受けや甲冑で止まっても交戦。討ち取りや本人の負傷を強いない。
// 攻撃の結果は短時間で消えるため、本体から毎コマ呼んで残す。
export function engaged(rt) {
  const F = rt.flags, swing = rt.player.u.swing;
  // 全体の討ち取り・負傷には先手以外との戦いも混じる。伊集院へ槍を入れた記録だけで判定する。
  if (F.ijContact) return true;
  if (swing && (swing.res === 'hit' || swing.res === 'armor' || swing.res === 'block') && F.ijBands) {
    for (const g of F.ijBands) if (g.units.includes(swing.target)) { F.ijContact = true; return true; }
  }
  // 先手の槍を本人が受けた時も交戦。攻め返す前に味方が討っても止めない。
  for (const g of F.ijBands || []) for (const u of g.units) {
    // 倒れた者や戦列を離れた者に残る古い刃の結果は、新たな交戦に数えない。
    if (!u.alive || u.gone || u.dying || u.hp <= 0 || u.noTarget || u.woundOut || u.rearWound || u.fleeing) continue;
    if (u.swing?.target === rt.player.u && (u.swing.res === 'hit' || u.swing.res === 'armor' || u.swing.res === 'block')) { F.ijContact = true; return true; }
  }
  return false;
}

export function pressed(rt, K) {
  if (engaged(rt)) return true;
  const F = rt.flags, P = rt.player.u.pos;
  // 本人が先手の持ち場を押さえ、味方が既に先手を崩した場合も追撃へ。
  // 無関係な敵の討ち取りや、遠くで待つだけでは進めない。
  const front = K.lightPos(F.blk.ijuin);
  const prolonged = rt.t - F.stepT > 120;
  // 先手が近くで味方を狙ったまま動かないと、交戦にも持ち場の確保にも進めない。
  // 届く先手だけを本人へ向け、戦って道を開けられるようにする。
  if (prolonged && rt.t >= (F.ijDrawT ?? 0)) {
    F.ijDrawT = rt.t + 8;
    for (const g of F.ijBands || []) {
      const u = g.units.find((v) => v.alive && v.hp > 0 && !v.gone && !v.dying && !v.noTarget && !v.woundOut && !v.rearWound && !v.fleeing &&
        Math.hypot(v.pos.x - P.x, v.pos.z - P.z) < 24 && Math.abs(v.pos.y - P.y) <= 3 &&
        !rt.army.wallBetween(P, rt.player.u.team, v.pos) && !rt.army.terrainBlocks(P, v.pos));
      if (u && !g.routed) { g.stay = false; g.order = 'attack'; g.focus = rt.player.u; g.aggro = Math.max(g.aggro || 0, 14); g.seekRange = Math.max(g.seekRange || 0, 30); break; }
    }
  }
  const remaining = (F.ijBands || []).some((g) => !g.routed && g.order !== 'flee' && g.units.some((u) =>
    u.alive && u.hp > 0 && !u.gone && !u.dying && !u.noTarget && !u.woundOut && !u.rearWound && !u.fleeing &&
    (!prolonged || (Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 24 && Math.abs(u.pos.y - P.y) <= 3 &&
      !rt.army.wallBetween(P, rt.player.u.team, u.pos) && !rt.army.terrainBlocks(P, u.pos)))));
  // 二分を過ぎても近くの先手とは戦う。遠くに残った一人だけで進行を止めず、
  // 本人が持ち場を十秒確保してから偽りの退却へ移す。
  if (remaining || Math.hypot(P.x - front.x, P.z - front.z) >= 24) { F.ijFrontAt = null; return false; }
  F.ijFrontAt ??= rt.t;
  return rt.t - F.ijFrontAt >= 10;
}

export function update(rt, K) {
  const S = rt.flags.s2, P = rt.player.u.pos;
  if (!S || S.leg !== 1) return;
  const el = rt.t - S.tA;
  const at = Math.hypot(P.x - SIEGE.x, P.z - SIEGE.z) < 16;
  // 11/16 K340 iMac act bot：追い始めて四秒で囲みの陣に着き、四十五秒まで何も起きなかった（170秒）。
  //   着いたら焼けた陣を見て声、十秒で河原の奥へ（追撃の爽快感を切らさない）
  if (at && !S.arrA) { S.arrA = rt.t; rt.say('手勢の侍', '陣小屋を焼いて逃げたぞ！　島津め、もう総崩れじゃ！', 2.6); rt.unmark('go'); }   // 着いたらピンを消す（声は戦で鳴らない事がある。十秒で河原の奥のピンが立つ）
  // 到着後に追手との戦いで離れた時は、次の段へ進むまで陣の位置を再び示す。
  if (S.arrA && !at && !S.returnA) { S.returnA = true; rt.marker('go', SIEGE, '島津の囲みの陣'); }
  else if (S.returnA && at) { S.returnA = false; rt.unmark('go'); }
  if (at && (el > 45 || (S.arrA && rt.t - S.arrA > 4 && el > 12))) legB(rt, K);   // 11/28 15:20 持ち主（act bot --mobile 163秒「行き先の印に着いても6秒なにも起きない」）：着いて十秒→四秒で河原の奥へ
  else if (el > 75) legB(rt, K);   // 11/19 02:10 持ち主：九十→七十五秒（act bot 715秒・司令塔の決め 600秒以内）   // 11/18 23:40 持ち主（戦略家 bot 時切れ）：囲みの陣に着けなくても九十秒で河原の奥へ
}

// ③の伏せへ進めてよいか：B の足で河原に着き、少し経った
export function ready(rt, K) {
  const S = rt.flags.s2, P = rt.player.u.pos;
  // 北へ進んだだけでは追撃を果たさない。行き先の印と同じ河原へ着いてから伏せが出る。
  // 到着後に追撃開始から四十秒を待たせない。ここから本体の六秒半の反転を見せる。
  if (!S || S.leg !== 2) return false;
  // 11/18 23:40 持ち主（戦略家 bot：河原の印の二十七 m 手前（22,−78）で味方の備に塞がれ、追えの段が 126→1234秒・時切れ）：
  //   印の三十 m 内に四十五秒いれば、または追い始めて百二十秒たてば伏せを出す（詰まらない決まり）
  const d = Math.hypot(P.x - K.RING.x, P.z - (K.RING.z + 6)), el = rt.t - (S.tB ?? rt.t);
  // 11/19 02:10 持ち主（act bot 715秒：追えの段 126→336秒＝河原の印の三十九 m より寄れず百二十秒待った）：四十五 m 内に六十秒いても、百秒でも伏せを出す
  return d < 14 || (d < 30 && el > 35) || (d < 45 && el > 60) || el > 100;
}
