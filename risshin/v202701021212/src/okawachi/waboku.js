// ======================================================================
// 大河内城 15分の構成（docs/oda15_plan_1108.md 7）　⑤の前半「戦闘停止・和睦交渉」（12〜14分）
// 打って出を退けた後、城から白い布を掲げた使者が下りて来る。和睦を嫌う北畠の侍が使者を襲う。
// 使者を守って南の陣まで送り届けると、和睦の札（peace）へ。
// 呼び方：b_okawachi.js の打って出の段（shutsugeki）の後で start(rt, ctx, done)。
// ======================================================================
import * as DP from '../b_depth.js';
import { depthStart } from '../b_depth.js';
import { viaMove, closeFar, enter } from './k15ord.js';
import { allyGroup } from '../bhelp.js';
import { UX } from '../unit_x.js';

const gone = (g) => !g || g.count === 0 || g.routed;

// 1.14 大河内が終わらない（12/26 JPjoy・?oka114=0 で前）：使者を襲う侍の段で、二つが重なっていた。
//   ①場を段の始めの使者の所にしていた。使者は味方の隠しで東の端（110,50）から歩くので、場が本人・▼（使者の道の中ほど）から九十m 離れ、寄せもそこへ引かれた。
//     味方が寄せを討ち切ると、本人は討0のまま敵も行き先も無くなり、七分で負け→「この任務からやり直す」でも同じ（人も同じ）。
//   ②兵の上限で寄せが二人になると、共通の決め（二人以下は崩れた組）で始めから「敵は尽きた」と数え、場に十秒立つだけで済む。
//   直し：場は使者の道の中ほど（▼の指す所）。本人が寄せを一人討つまで、寄せは本人でない手では討たれず崩れず本人へ向かい、段は本人の一人討ちで済む。
//   敵が遠い間は▼が一番近い敵を指す。敵も兵の数の上限も変えない。寄せが一人も戦えない時は共通の決めに任せる（行き止まりを作らない）
const OKA114 = !/[?&]oka114=0(&|$)/.test((typeof location !== 'undefined' && location.search) || '');
const FLOOR = 0.3;
const able = (u) => u.alive && !u.dying && !u.fleeing && !u.woundOut && !u.downed && !u.gone;
function mustBeMine(s, mid) {
  const tk0 = s.tick, en0 = s.end;
  const free = (C) => {
    for (const [u, f] of C.oka114 || []) UX(u)._shiniFloor = f;
    C.oka114?.clear();
  };
  // 本人が寄せを一人でも討った（寄せは本人でない手では倒れないので、倒れた寄せがあり、本人の討ち取りがある）
  const mineDown = (rt, C) => !!C.oka114Done || ((rt.stats?.kills || 0) - (C.k0 || 0) >= 1 && (C.groups || []).some((g) => g?.units.some((u) => u.death && C.oka114Seen?.has(u))));
  s.didMission = mineDown;
  s.tick = function (rt, C, m, ctx, el, dt) {
    const r = tk0.call(this, rt, C, m, ctx, el, dt);
    if (mineDown(rt, C)) C.oka114Done = true;
    const P = rt.player.u, pin = rt.flags._okEnvP;
    let best = null, bd = Infinity;
    if (C.oka114Done) free(C);
    else for (const g of C.groups || []) {
      if (!g || g.routed || !g.count) continue;
      g._okYose = true;   // 南の平場と坂の道案内（b_okawachi.js karameteWay）。残りの一人が五十 m 先で百五十秒 うろついた
      g.noRout = true; g.morale = Math.max(g.morale || 0, 60); g.focus = P;
      const kept = (C.oka114 ||= new Map()), seen = (C.oka114Seen ||= new Set());
      for (const u of g.units) {
        if (!able(u)) continue;
        if (!kept.has(u)) { kept.set(u, UX(u)._shiniFloor || 0); seen.add(u); UX(u)._shiniFloor = Math.max(kept.get(u), FLOOR); }
        const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
        if (d < bd) { bd = d; best = u; }
      }
    }
    // ▼（b_okawachi.js の missionPin が使う点）：敵が二十m より遠い間は一番近い敵、近ければ使者の道の中ほど
    if (pin) { const q = best && bd > 20 ? best.pos : mid; pin.x = q.x; pin.z = q.z; }
    // 兵が二人の組は共通の決めで「尽きた」扱いになり行き先が場のままになる→残りの寄せを向かう先にする
    if (best && !C.oka114Done) C.goal = { x: best.pos.x, z: best.pos.z };
    if (C.oka114Done) return true;
    return best || C.pend?.length || C.later?.length ? false : r;
  };
  s.end = function (rt, C, m, ctx) {
    free(C);
    const pin = rt.flags._okEnvP;
    if (pin) { pin.x = mid.x; pin.z = mid.z; }
    return en0.call(this, rt, C, m, ctx);
  };
  return s;
}

export function start(rt, ctx, done) {
  const F = rt.flags;
  if (!enter(rt, 'k15Waboku', done)) return;
  const { LINE, CAMP, speaker, dress } = ctx;
  const p = rt.player.u.pos;
  // 使者（味方として扱い、敵に狙われる。討たれない）
  const envoy = allyGroup(rt, { fixed: true, name: '北畠の使者', anchor: { x: LINE.x - 4, z: LINE.z - 6 }, facing: Math.PI, width: 2, aggro: 0, noRout: true, order: 'move' },
    dress([{ type: 'samurai', n: 1, o: { name: '北畠の使者', invuln: true, horse: false } }, { type: 'ashigaru', n: 2, o: { weapon: 'none', invuln: true } }]));
  envoy.dest = { x: CAMP.x, z: CAMP.z }; envoy.speed = 1.8;
  F.k15Envoy = envoy;
  rt.marker('k15envoy', () => (gone(envoy) ? null : envoy.center()), '北畠の使者', {});
  // 12/29 K1756-86：中ほど (19,48) は切岸の縁に掛かって道案内が「通れない」と見なし、印が行き来した → 歩ける所へ三m 西（?k1756b=0 で前。印は b_okawachi.js の _okEnvP と同じ点）
  const mid = { x: (LINE.x + CAMP.x) / 2 - (typeof location === 'undefined' || !/[?&]k1756b=0(&|$)/.test(location.search) ? 3 : 0), z: (LINE.z + CAMP.z) / 2 };
  depthStart(rt, ctx, [
    DP.rest({ dur: 6, heal: 0.3, banner: ['城から使者', '白い布を掲げて下りて来る'],
      say: [['足軽', '城から使者じゃ！　白い布を掲げておるぞ', 3.2], [speaker, '槍を下げよ。使者を本陣まで無事に送れ', 3.4]] }),
    // 12/08 K823：前は移る段の待ち伏せ（十四秒後）で、本人が十秒ほどで使者の道に着くと待ち伏せが出ないまま段が終わった（写真 c）。
    //   ctx.near がある時は、着いた後に使者の脇で斬り合う段を立て、侍を本人の二十m ほどの歩ける所から出す
    viaMove({
      to: () => mid, r: 8, label: '使者の道', obj: '北畠の使者を守り、南の陣へ送り届けよ', max: 100,
      ambush: ctx.near ? null : { t: 14, title: '和睦を嫌う侍', sub: '使者を斬らせるな', say: ['北畠の侍', '和睦など許さぬ！　使者を斬れ！'],
        foes: () => [{ name: '和睦を嫌う北畠の侍', from: { x: p.x - 18, z: p.z - 10 }, list: [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 3 }], mass: 0 }] },
    }, ctx.via),
    // K1460 続き（12/25 kaito2 毎時・act bot --mobile 1039秒〔失〕）：使者を襲う侍の残りが西の端へ離れ、追った本人が（-125,20）の塀の前を四百秒行き来して負けた。
    //   阿坂・鹿垣・兵糧・多芸の段と同じく、寄って来ない・遠く離れた残りは退かせる（closeFar）。?try=1 の裏・?k1460b=0 で前
    //   oka114 の時は closeFar を掛けない（百m 先から歩いて来る寄せを、着く前に退かせてしまう）
    ctx.near && (OKA114 ? (x) => mustBeMine(x, mid) : globalThis.__k71off?.('k1460b') === false ? closeFar : (x) => x)(DP.fight({
      at: () => (OKA114 ? { x: mid.x, z: mid.z } : gone(envoy) ? { x: p.x, z: p.z } : envoy.center()), title: '和睦を嫌う侍', sub: '使者を斬らせるな', obj: '使者を襲う北畠の侍を払え', max: 110, noRefill: true,
      say: [['北畠の侍', '和睦など許さぬ！　使者を斬れ！', 3]],
      foes: () => [{ name: '和睦を嫌う北畠の侍', from: ctx.near(p, 12, 18, 2.2), list: [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 3 }], mass: 0, hunt: true, queue: false }],
      reward: '和睦の使者を守り抜いた',
    })),
    DP.rest({ dur: 8, heal: 0.2, banner: ['使者、本陣へ着く', '和睦の話が始まる'],
      say: [['使番', '使者は本陣に入りました。殿が会われるとのこと', 3.4], [speaker, 'これで城の者も飢えずに済むかもしれん', 3.4]] }),
  ], () => {
    F.k15Waboku = 'done';
    rt.unmark('k15envoy');
    for (const u of envoy.units) if (u.alive && !u.gone) rt.army.despawn(u);
    done();
  });
}
