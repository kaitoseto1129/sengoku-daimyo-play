import { NE_OPEN } from './near_filters.js';
// 必死さ（全戦共通）：合戦は殺し合い。戦場の兵は棒立ちで遊ばず、目の前の敵へ向かい、味方を助けに入る。
// 速さは army_move.js の上限（人 約5m/秒・馬 約11.5m/秒）が正。ここは足さずに「止まって遊ぶ」を無くす。
const FOE_NEAR = 26;      // この内に敵がいれば「戦場の中」
const HELP_R = 9;         // 味方の斬り合いに加勢に入る距離
const FINISH_R = 6;       // 倒れた・よろけた相手へとどめに行く距離

export function desperateThink(army, u) {
  u._desp = false;
  if (u.isPlayer || u.civ || u.type === 'porter' || u.type === 'dummy' || u.fleeing || u.downed || u.woundOut || u.rearWound ||
      u.climb || u.perch || u.cover || u.bind || u.escort || u.pinT > army.time || u.noTarget || u.group.civ || u.group.peaceful ||
      u.group.people || u.group.hidden || u.group.ambush || u.group.guardOn || u.tower || u.mounted && u.group.cavShare > 0.1) return;
  // 12/05 クラウド 越前一向の持ち主（act bot 携帯 0609・0612・0613 奥の院：「衆徒 山の西 上 二」等が号令 flee のまま斬り合う＝「崩れた部隊が、また戦っている」★。
  //   描かずの罠で、相手を付けたのは皆ここ＝崩れた組の、まだ背を向ける前（army_groups.js routStep の routIn の間）の兵へ加勢・とどめの相手を付け直していた）：
  //   崩れた組の兵は、死ぬまで斬ると決めた名のある将（u.lastStand）のほかは相手を拾わない（全戦共通）
  if (u.group.routed && !u.lastStand) return;
  const foe = army.nearestEnemy(u, FOE_NEAR);
  if (!foe) return;
  u._desp = true;                       // 近くに敵：手入れ・見回しの遊びを止め、腰を落として相手を見続ける（army_move の idleFx）
  u._despFoe = foe;
  u._despT = army.time;
  // 叫び：斬り合いに入る近くの兵が、ときどき声を上げる（荒い息と喚きは audio の shout・umeki）
  if (u.camD < 22 && army.time > (army._despShoutAt || 0) && army.time > (u._despShoutT || 0) && army.distTo(u, foe) < 5) {
    army._despShoutAt = army.time + 1.5;   // 全体で 1.5 秒に一声まで
    u._despShoutT = army.time + 8 + (u.id % 7);
    army.play(u.hp < u.maxHp * 0.4 ? 'umeki' : 'shout', u.pos, 0.35);
  }
  if (u.atk || u.swing || u.stagger > 0 || u.confused > 0) return;
  if (u.type === 'bow' || u.type === 'gun') return;
  // とどめ：倒れた・よろけた・深手の敵が近ければ、今の相手より先にそちらへ（逃がさず仕留める）
  // foe は 26m 内で見通しの通る一番近い敵。それが 6m・9m より遠ければ、その内に通る敵は居ない（下の二つの探しは必ず空）。
  //   答えは同じまま、密な城攻めで一人ずつ二度ずつ探し直す重さを省く（K374 箕作）。
  const fd2 = (foe.pos.x - u.pos.x) ** 2 + (foe.pos.z - u.pos.z) ** 2;
  const fin = fd2 >= FINISH_R * FINISH_R ? null : army.nearestEnemy(u, FINISH_R, (o) => !o.isPlayer && !o.isStruct && (o.downed || o.stagger > 0.4 || o.hp < o.maxHp * 0.25) && army.crowdOk(u, o) && !army.wallBetween(u.pos, -1, o.pos));
  if (fin && fin !== u.target) { u.target = fin; u.aiT = Math.min(u.aiT || 0, 0.1); return; }
  if (u.target?.alive) return;
  if (u.group.order === 'hold' || u.group.signalFrom === 'hold') return;   // 号令で守る組は動かさない
  // 加勢：近くの味方が斬り合っていれば、その相手へ（倒れた味方を助けに入る）
  const close = fd2 >= HELP_R * HELP_R ? null : army.nearestEnemy(u, HELP_R, NE_OPEN);
  if (close) { u.target = close; u.aiT = Math.min(u.aiT || 0, 0.1); return; }
  // 棒立ちにならない：遠くても敵へ詰める（歩きの速さのまま。走らせはしない）
  if (!u.moveTo && foe.pos) { u.moveTo = { x: foe.pos.x, z: foe.pos.z }; u.aiT = Math.min(u.aiT || 0, 0.4); }
}
