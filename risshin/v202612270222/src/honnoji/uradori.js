// ======================================================================
// 本能寺の変　裏通りを落ちる（14分・docs/oda15_plan_1108.md 32「信長最期・本能寺炎上」の後、二条へ移る前）
// 裏門を出た西の通りで：振り返ると本能寺が燃え落ちる（物見の代わりに必ず見せる）→ 通りを見張る明智の小勢を斬り抜ける →
// 町の者が北東の二条へ逃げよと教える。終わると元の「裏通りを抜け、二条へ」（toNijo）へ。
// 入れ方：b_honnoji.js で wrap(honnoji, K) を一度。def.toNijo を包む。
// ======================================================================
import { k15Freeze, k15Heal, k15Off, k15Go, k15Scenes, k15Track } from '../oda15_kit.js';
import { PT } from '../honno_tera.js';
import { evPerson } from '../b_ev6.js';
import { sfx } from '../audio.js';
import { nobori } from '../props.js';

export function wrap(def, K) {
  const toNijo = def.toNijo;
  def.toNijo = function (r) {
    const F = r.flags;
    if (F.ending || r.over || !r.player.u.alive) {
      // 暗転中の討死では、元の幕替え処理へ渡らなくても戦場を戻す。
      if (F.nTransition && (F.step || 0) < 3) r.scene.visible = true;
      return;
    }
    if (k15Off(r) || F.uradoriDone || F.nTransition || (F.step || 0) >= 3) return toNijo.call(this, r);
    if (F.k15stage === 'uradori') return;
    start(r, K, () => { k15Heal(r); F.uradoriDone = true; F.k15on = false; F.k15stage = null; toNijo.call(this, r); fukutomi(r); });
  };
}

// 二条御所の守り手（docs/generals_oda_1108.md 32：福富秀勝）。信忠の手の脇に旗と供で構える
function fukutomi(rt) {
  const F = rt.flags;
  // 幕替えの待ちだけを繰り返す。討死や御所からの退却後に守り手を出さない。
  const t = () => { if (rt.over || F.ending || !rt.player.u.alive || F.step >= 5) return; if (!F.tada) { rt.after(1, t, true); return; }
    // 12/12 クラウド本能寺の持ち主（重さ）：福富と供の六人を一コマで組み 59ms（822秒）→一コマ二人ずつ（queue・数・並びは同じ）。?k1212td=0 で前
    const q = !(typeof location !== 'undefined' && /[?&]k1212td=0(&|$)/.test(location.search));
    const a = F.tada.anchor; F.fukuG = evPerson(rt, 0, '福富秀勝', { x: a.x + 4, z: a.z + 6 }, -Math.PI / 2, { guard: 2, ash: 3, aggro: 6, mortal: true, ...(q ? { g: { queue: true } } : {}) }); };
  rt.after(3, t, true);
}

// 11/18 19:35 持ち主 クラウド（act bot 1916：裏通りの段が654→770秒＝百十五秒。見張り三人に追われて本人が西の通りから二百歩先 (-230,180) まで走った）：
//   見張りを斬る長さ 50→25秒、歩く上限 30→20秒（数と重さはそのまま）
function start(rt, K, done) {
  const F = rt.flags;
  F.k15stage = 'uradori'; F.k15on = true;
  k15Freeze(rt, 'uradori');   // 前の段の時計を止める
  const stop = () => F.k15stage !== 'uradori' || F.ending || !rt.player.u.alive;
  const out = PT.uraOut, street = { x: out.x, z: out.z - 18 };
  // 11/29 クラウド 本能寺の持ち主（act bot 0115 の★ 857秒：裏門の外で見張りの生き残りが構えたまま、そばを走る本人に六秒手を出さない）：
  //   裏門を出たら、見張りの生き残りは持ち場を捨てて本人を追う（二条へ移る時に F.foes と一緒に片付く）
  const ug = F.uraG;
  if (ug && ug.units.some((u) => u.alive)) { ug.order = 'attack'; ug.focus = rt.player.u; ug.seekRange = 24; ug.aggro = 14; }
  k15Go(rt, 'ur-out', out, 10, '裏門を出て、西の通りへ', '裏門の外', () => {
    rt.banner('本能寺、燃え落ちる', '御殿の屋根が崩れ、火の粉が空へ舞う');
    // 11/18 要件書127：寺を出る時、遠くに桔梗の大旗（本陣の方角・光秀の旗）が見える。段が済めば片付ける
    // 11/19 要件書41「遠く、明智の大旗。その付近に光秀。でも主人公と戦わない」：大旗は光秀の床几のすぐ後ろに立て、
    //   光秀は床几から立ち上がって燃える寺の方を見る（この戦は馬に乗れない def.noHorse なので徒歩のまま・本陣は動かさない）
    const far = [], mg = F.ehon?.general, mp = mg?.alive ? mg.pos : { x: out.x - 35, z: out.z + 64 };
    const ang = Math.atan2(out.x - mp.x, out.z - mp.z), bx = -Math.sin(ang), bz = -Math.cos(ang);
    try { for (const s of [-5, 0, 5]) { const n = nobori(rt.world, mp.x + bx * 6 + bz * s, mp.z + bz * 6 - bx * s, 'akechi', 12); rt.scene.add(n); far.push(n); } } catch (e) { /* 立てられなくても段は続ける */ }
    if (mg?.alive) { mg._crouch = false; mg.heading = ang; }
    const prevDone = done; done = () => { for (const n of far) n.parent?.remove(n); prevDone(); };
    sfx('crash', 0.6);
    k15Scenes(rt, [
      [3.5, () => rt.say('小姓', '上様……', 2.5)],
      [3, () => rt.say('小姓', '振り返るな。上様のお言葉じゃ。生きて、信忠様に伝えよ', 4)],
    ], () => k15Go(rt, 'ur-street', street, 10, '西の通りを北へ走れ', '西の通り', () => {
      const g = K.akechi(rt, '通りを見張る明智勢', [[street.x, street.z - 10], [street.x, street.z - 2]], [K.uS(1), K.uA(2)], { entered: true, player: true, dmg: 0.5 });
      rt.say('明智の侍', '寺から落ちる者じゃ！　逃がすな！', 3);
      k15Track(rt, g, '通りの明智勢', { sec: 25, reward: '西の通りで明智の見張りを斬り抜けた' }, () => k15Scenes(rt, [
        [1.5, () => rt.say('町の者', 'こっちじゃ！　二条の御所へは、この辻を北東へ', 4)],
        [4.5, () => {}],
      ], done, stop));
    }, { limit: 20 }), stop);
  }, { limit: 20 });
}
