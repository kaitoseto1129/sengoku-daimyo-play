// 木ノ芽峠の制圧。本人が本道の曲輪に入り、実兵と守りを崩して押さえる。
import { CollisionGrid } from './collision_grid.js';
const K1211MM = !(typeof location !== 'undefined' && /[?&]k1211mm=0(&|$)/.test(location.search));
// 12/27 12:10 UTC クラウド kinome の一時間の持ち主（act bot 描かず --mobile THREE_LOCAL --speed=4 POSLOG_X 1153-kinome-2：主郭の段 597秒から主郭の数えが f50 e32 のまま止まり、
//   衆徒が 30→1 と減っても主郭が落ちず、本人は主郭の内 (-2,148) で逃げ損ねの侍一人に打たれ続けて 1042秒に倒れた〔失〕）。根＝手前の郭（副郭）が残敵の多さで敵の物へ戻ると、
//   次の郭は『手前が味方の物の時だけ数える』決まりで数えを止め、本人が主郭にいる限り副郭は取り直せない（取りには本人が郭の内に要る）＝主郭が永久に止まる
//   → 一度でも味方の物になった手前の郭は、敵の物へ戻っていても次の郭の数えを止めない（戻った郭の扱いは今まで通り・?k1227kzf=0 で前）
const K1227KZF_OFF = typeof location !== 'undefined' && /[?&]k1227kzf=0(&|$)/.test(location.search);
import { runnerBlocked } from './denrei.js';

// 使番の道を一歩ずつ調べる時、遠い柵・木・建物を毎歩たどらない。
// 当たりと同じ格子を共有し、開門・倒壊と高さの判定は元の処理でその場で読む。
export function kinomeRunnerField(army) {
  let field = army._kinomeRunnerField;
  if (!field) {
    const local = { structs: [], solids: [] };
    const rt = { world: army.world, army: local };
    field = army._kinomeRunnerField = {
      rt, at: NaN,
      blocked(x, z) {
        local.structs.length = 0; local.solids.length = 0;
        for (const i of army.structCollision.query(x, z)) local.structs.push(army.structs[i]);
        for (const i of army.solidCollision.query(x, z)) local.solids.push(army.solids[i]);
        return runnerBlocked(rt, x, z);
      },
    };
  }
  if (field.at !== army.time || field.structs !== army.structs || field.solids !== army.solids ||
      field.ns !== army.structs.length || field.nw !== army.solids.length) {
    field.at = army.time; field.rt.world = army.world;
    field.structs = army.structs; field.solids = army.solids;
    field.ns = army.structs.length; field.nw = army.solids.length;
    const sg = army.structCollision || (army.structCollision = new CollisionGrid());
    const wg = army.solidCollision || (army.solidCollision = new CollisionGrid());
    sg.update(army.structs, army.time, true); wg.update(army.solids, army.time, false);
  }
  return field;
}

export function makeKinomeZones(rt, o) {
  const zones = o.zones, byId = {};
  for (const z of zones) {
    byId[z.id] = z; z.owner = 'enemy'; z.state = 'enemy'; z.holdT = 0;
    z.initialNeed = z.need; z.scanT = 0; z.pressT = 0; z.friends = 0; z.enemies = 0;
  }
  let elapsed = 0;
  return {
    zones, byId,
    // 共通の山城守備が呼ぶ退き先。道順はこの戦の定義で渡す。
    retreatFate(b) { return o.retreat(b); },
    tick(dt) {
      elapsed += dt;
      if (elapsed < 0.5 || rt.flags.ending) return;
      const span = elapsed; elapsed = 0;
      for (const z of zones) {
        const bf = z.before && byId[z.before], bfOk = !bf || bf.owner === 'friend' || !K1227KZF_OFF && bf.everFriend;
        if (!rt.flags.step || z.enabled && !z.enabled() || !bfOk) continue;
        if (z.startedAt === undefined) z.startedAt = rt.t;
        const gate = z.gate && rt.army.structs.find((s) => s.name === z.gate);
        // 本人と実際の打ち手が門前にいる時だけ、詰まった木戸への寄せを助ける。
        const x = gate?.alive ? (gate.seg[0] + gate.seg[2]) / 2 : z.pos.x;
        const dz = gate?.alive ? (gate.seg[1] + gate.seg[3]) / 2 : z.pos.z;
        const p = rt.player.u.pos;
        let pressing = false;
        for (const b of o.attackers) {
          if (b.aliveNominal() <= 0 || b.real?.routed || b.real?.order === 'flee' || b.light?.army.rout || b.cmd.id === 'hold') continue;
          if (b.real?.units.some((u) => u.alive && !u.fleeing && !u.woundOut &&
              Math.hypot(u.pos.x - x, u.pos.z - dz) < 12) && Math.hypot(p.x - x, p.z - dz) < 24) { pressing = true; break; }
        }
        const damaged = gate?.alive && z.lastGateHp !== undefined && gate.hp < z.lastGateHp;
        z.lastGateHp = gate?.hp;
        z.pressT = pressing && !damaged ? z.pressT + span : 0;
        if (gate?.alive && pressing && z.pressT >= 45 && rt.t >= (z.helpAt || 0)) {
          z.helpAt = rt.t + 8;
          // 時間だけで木戸を傷つけない。道を歩き終えた近い隊へ、実際の門攻めを戻す。
          for (const b of o.attackers) {
            if (b._route || b.aliveNominal() <= 0 || b.real?.routed || b.real?.order === 'flee' ||
                b.light?.army.rout || b.cmd.id === 'hold' || !b.assault || b.assault() !== gate) continue;
            if (!b.real?.units.some((u) => u.alive && !u.fleeing && !u.woundOut && !u.gone &&
                u.type !== 'bow' && u.type !== 'gun' && Math.hypot(u.pos.x - x, u.pos.z - dz) < 12)) continue;
            b.order({ id: 'assault' });
            b.real.stay = false;
          }
          if (!z.helpSaid) {
            z.helpSaid = true;
            rt.say('組頭', '木戸が破れぬ。打ち手を守り、口を開けよ', 3);
          }
        }
        // 近い郭は共通の備えと同じ半秒、離れた郭は一秒ごとに数える。
        z.scanT += span;
        if (z.scanT < (Math.hypot(p.x - z.pos.x, p.z - z.pos.z) < 100 ? 0.5 : 1)) continue;
        const zoneSpan = z.scanT; z.scanT = 0;
        let friends = 0, enemies = 0;
        for (const u of rt.army.units) {
          // 印も攻撃対象も付かない兵を残敵にすると、空の郭がいつまでも落ちない。
          // 味方も戦える者だけを数え、倒れた兵で押さえの人数を満たさない。
          if (!u.alive || u.isStruct || u.gone || u.dying || u.downed || u.noTarget || u.civ ||
              u.fleeing || u.woundOut || u.rearWound || u.group?.routed || u.group?.order === 'flee' ||
              (u.team === 1 && (u.group?.isReserve || u.group?._rsv || u.group?._far || (K1211MM && u.group?.k826))) ||   // 12/11 JPjoy mission_match：塀の裏の鉄砲衆（K826・本人の近くへ据え直す度に新しい組）を「残り」に数えると、観音丸の残りが 3→15→24 と増えた（湧く・19）。siege_zones と同じく外す・?k1211mm=0 で前
                // 待つ備・前を埋める備（depth_reserve の新手）は郭の残りに数えない（越前 11/13：残りが38→83人と増えて郭が落ちなかった）
              !z.test(u.pos.x, u.pos.z)) continue;
          if (u.team === 0) friends++; else if (u.team === 1) enemies++;
        }
        if (!z.honSweep) for (const b of o.defenders) {
          if (b.real?.routed || b.real?.order === 'flee' || b.light?.army.rout) continue;
          if (z.test(b.pos.x, b.pos.z)) enemies += Math.max(0, b.aliveNominal() - b.realCount());
        }
        z.friends = friends; z.enemies = enemies;
        z.state = friends && enemies ? 'contested' : z.owner;
        const ready = bfOk && (!z.gate || (gate && !gate.alive));
        if (z.owner === 'friend') {
          z.retakeT = enemies > friends ? (z.retakeT || 0) + zoneSpan : 0;
          if (z.retakeT >= z.hold) { z.owner = z.state = 'enemy'; z.holdT = 0; z.retakeT = 0; }
        }
        const main = z.id === 'kannon' || z.id.startsWith('kinome_');
        // 11/18 クラウド kinome-owner-1118e：信長で遊ぶ時（上空の指揮・rts）は本人が郭の中にいなくても、味方が押さえれば取れる
        //   （act bot：木戸内に味方八〜十二人・敵0 が二百秒続いても、本人が本道の曲がり角にいて郭が取れず時切れ）。足軽の時は今のまま本人が郭の中に要る
        if (!ready || enemies || friends < (z.honSweep ? 0 : z.initialNeed) || main && !z.test(p.x, p.z) && !(rt.G?.lord && Math.hypot(p.x - z.pos.x, p.z - z.pos.z) < 160)) { z.holdT = 0; continue; }
        if (z.owner === 'friend') continue;
        z.holdT += zoneSpan;
        if (z.holdT < z.hold) continue;
        z.owner = z.state = 'friend'; z.everFriend = true;
        o.onFall(z.id);
        if (z.honmaru) o.onHonmaru();
        if (rt.flags.ending) break;
      }
    },
  };
}
