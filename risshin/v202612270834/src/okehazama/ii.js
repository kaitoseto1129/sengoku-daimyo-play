// ======================================================================
// 桶狭間 9〜10分：本陣の左の井伊直盛の備え
//   麓の陣を破ると、本陣の左（西）に構えていた遠江の井伊直盛の備えが、義元を守ろうと前へ出て来る。
//   組と一緒に井伊の備えの槍を破る（四人まで減らすか、井伊を討てば崩れる）。井伊直盛はこの戦で討死した（史実）。
//   崩れた後に本体の「幕の前で旗本を破れ」へ（本陣の幕の前へ入れるのは、ここを破ってから）。一分四十秒で決まらなければ馬廻が押し破る。
// ======================================================================
import { sfx } from '../audio.js';
import { ownTask } from '../k1489_task.js';
import { SH, shPos } from './side.js';   // K661：i10（今川の側）は元の本人の代わりの所で見る

const ready = (u) => !!u && u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.noTarget;

export function start(rt, def, C) {
  const F = rt.flags, v = F.o15;
  if (v.iiT) return;
  v.iiT = rt.t; v.ph = 'ii';
  const g = v.iiG = F.enemies?.find((q) => q.name === '井伊直盛の備え' && q.units.some(ready)) || null;
  // 備えが先の乱戦で減っていれば、井伊の手勢が後ろから加わる（遠江の井伊谷の者）
  if (!g || g.units.filter(ready).length < 9) {
    v.iiAdd = C.enemyGroup(rt, { fixed: true, noGuard: true, faction: 'imagawa', name: '井伊の手勢', anchor: C.fieldPoint(-30, -128), facing: 0.3 + C.FIELD_TURN,
      formation: 'yari', spacing: 1.5, width: 6, morale: 85, aggro: 16, seekRange: 34, dmgMult: 0.42, noRout: true, fleeDir: C.fieldVector(-0.5, -1) }, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 7 }]);
    F.enemies?.push(v.iiAdd);
  }
  // 敵を見失っても元の持ち場で待たず、左の備えから幕の前の戦線へ実際に寄せる。
  // 要だけを飛ばさず、共通の移動で隊ごとに進み、到着したら迎え討つ。
  for (const q of [g, v.iiAdd]) if (q) {
    q.guard = false; q.order = 'move'; q.dest = C.fieldPoint(-14, -104);
    q.seekRange = 34; q.aggro = 16; q.focus = null; q.noRout = true;
    q.onArrive = (group) => { if (group.order === 'move') group.order = 'attack'; };
  }
  sfx('taiko', 0.9);
  rt.army.playFar?.('toki', (g || v.iiAdd).center(), 1.3);
  const naomori = g?.units.find((u) => u.name === '井伊直盛' && ready(u));
  rt.say('今川の侍', naomori ? '井伊直盛様の手勢じゃ！　御屋形様の幕へは通さぬ！' :
    '井伊の手勢じゃ！　御屋形様の幕へは一人も通さぬ！', 3.4);
  rt.after(3.8, () => rt.say('組頭 源八', '本陣の左から井伊の備えが出たぞ。槍を揃えて受けよ！', 3.2));
  const H = rt.hostGroup;
  if (H && !H.routed) { H.order = 'attack'; H.seekRange = 30; H.aggro = 14; H.focus = null; H.anchor = C.fieldPoint(-14, -104); }
}

export function tick(rt) {
  const F = rt.flags, v = F.o15, C = v.C;
  if (v.iiDone || rt.over || F.ending) return;
  const g = v.iiG, lead = g?.units.find((u) => u.name === '井伊直盛') || v.iiAdd?.units.find((u) => u.type === 'samurai');
  let left = 0;
  if (g) for (const u of g.units) if (ready(u)) left++;
  if (v.iiAdd) for (const u of v.iiAdd.units) if (ready(u)) left++;
  const t = rt.t - v.iiT;
  if (!SH.flip && !ownTask(rt, 'ii', 2, [g, v.iiAdd])) return;   // K1489：本人が討つまで済まない（k1489_task.js・?k1489=0 で前）
  // 既に直盛が討たれている時も、名のない手勢が残る間は備えを破った扱いにしない。
  if (left <= 4 && t > 30 || t > 78) {   // 11/18 夜50-46：act bot 3回ともこの段は上限まで延びた（一戦が十〜十三分）。上限を詰める（100→78秒）
    v.iiDone = true; v.ph = null;
    // 直盛や手勢の頭が残っていても、破れた備えを攻撃命令のままにしない。
    for (const q of [g, v.iiAdd]) if (q) { q.order = 'retreat'; q.noRout = false; q.morale = 0; q.fleeSet = true; q.fleeDir = C.fieldVector(-0.6, -1); }
    // 井伊直盛は備えが崩れる中で討たれる（史実の討死。寄せた織田の兵の手で）
    if (ready(lead) && lead.name === '井伊直盛') {
      let k = null, best = 3.5 ** 2;
      for (const q of F.attackers || []) for (const o of q.units) {
        if (!ready(o) || o.isPlayer || Math.abs(o.pos.y - lead.pos.y) >= 3) continue;
        const d = (o.pos.x - lead.pos.x) ** 2 + (o.pos.z - lead.pos.z) ** 2;
        if (d < best && !rt.army.wallBetween(o.pos, o.team, lead.pos) && !rt.army.terrainBlocks(o.pos, lead.pos)) {
          best = d; k = o;
        }
      }
      if (k) { lead.invuln = false; lead.officerSaved = true; rt.army.kill(lead, k); }
    }
    sfx('taiko', 1);
    rt.say('組頭 源八', '井伊の備えが崩れたぞ！　幕の前へ進め。義元の旗本はあれじゃ！', 3.6);
    if (t <= 100) rt.award((tr) => tr.side.push('井伊直盛の備えを破った'), '井伊直盛の備えを破った');
  }
}

export function target(rt) {
  const v = rt.flags.o15, P = shPos(rt);
  let best = null, bd = Infinity;
  // 元の備えと後続を順に調べ、毎回の結合配列を作らない。
  for (let i = 0; i < 2; i++) {
    const g = i === 0 ? v.iiG : v.iiAdd;
    if (!g) continue;
    for (const u of g.units) {
      if (!ready(u)) continue;
      const d = (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2;
      if (d < bd) { bd = d; best = u; }
    }
  }
  return best;
}
export function pin(rt) {
  const u = target(rt);
  if (!u) return null;
  // 近い戦いでも、次に進む場所のピンを残す。
  return { x: u.pos.x, z: u.pos.z, r: 6, hide: 6, key: 'o15-ii', always: true, area: true };
}
