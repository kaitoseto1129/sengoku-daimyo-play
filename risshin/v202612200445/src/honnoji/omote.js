// ======================================================================
// 本能寺の変　表庭の踏み止まり（4〜7分・docs/oda15_plan_1108.md 32「門前戦・森蘭丸ら防戦・信長が軽装で戦闘」）
// 表門が破られた後、すぐ本堂へ退かず：表庭で森蘭丸と踏み止まり、上様が本堂へ退く時を稼ぐ。
// 塀を越えた明智勢と、門から入る明智勢の二つの波。信長は縁から弓を射る（『信長公記』：初めは弓、弦が切れて槍）。
// 入れ方：b_honnoji.js で wrap(honnoji, K) を一度。def.p4 を包む。K は本体の akechi・uS・uA。
// ======================================================================
import { k15Freeze, k15Heal, k15Off, k15Go, k15Scenes, k15Track } from '../oda15_kit.js';
import { PT, GATES } from '../honno_tera.js';
import { evPerson } from '../b_ev6.js';

export function wrap(def, K) {
  const p4 = def.p4;
  def.p4 = function (r) {
    const F = r.flags;
    if (F.ending || r.over || !r.player.u.alive) return;
    if (k15Off(r) || F.omoteDone || (F.hp || 0) >= 4) return p4.call(this, r);
    if (F.k15stage === 'omote') return;
    start(r, K, () => { k15Heal(r); F.omoteDone = true; F.k15on = false; F.k15stage = null; p4.call(this, r); });
  };
}

const K1219OM = !(typeof location !== 'undefined' && /[?&]k1219om=0(&|$)/.test(location.search));
function start(rt, K, done) {
  const F = rt.flags;
  F.k15stage = 'omote'; F.k15on = true;
  k15Freeze(rt, 'omote');   // 前の段の時計を止める
  // 12/05 03:50 クラウド 本能寺の持ち主（act bot 0323 の位置の跡：340〜452秒の表庭の段の間、門の段の印『門の内へ戻る道』（導きの重み200）が
  //   残り、本人は表庭 (-42,49) でなく門の北 (-52,80)・(-43,68) に百秒立っていた）：表庭の段の間は門の段の印を下げる（本堂の段 p4 が新しく立てる）
  rt.unmark('next');
  const stop = () => F.k15stage !== 'omote' || F.ending || !rt.player.u.alive;
  const at = { x: PT.omote.x - 2, z: PT.omote.z + 2 }, gx = GATES.main.x, gz = GATES.main.z;
  rt.banner('表庭で踏み止まる', '上様が本堂へ退く時を、蘭丸と稼げ');
  // 明智は光秀一人の軍にしない（docs/generals_oda_1108.md 32）：門の外の通りに、明智光忠・藤田伝五・溝尾茂朝がそれぞれの備で構える
  if (!F.k15akechiGen) {
    F.k15akechiGen = true;
    // 11/13 クラウドわ（K114「明智勢が四角い塊で突っ立つ」）：前は calm の「狙えない」印のまま全力の下知（all_out.js）に「かかれ」と出され、
    //   討てない十六人の塊が門の口へ寄せては戻り、門の北45mの通りで八十秒突っ立っていた。一門衆の備は門の外の通りに構えたまま（stay）にし、
    //   供の侍・足軽は狙える（寄れば斬り合う）。将の当人だけは筋書きの人なので狙えないまま。
    // 12/12 クラウド本能寺の持ち主（引っかかりゼロ）：表門が破れた一コマで三つの備・二十四人を一度に組み 175〜180ms 止まった（描かず・iPhone 見なし）。
    //   将も供も一コマ二人ずつ組む（queue）。数・並び・持ち場・将の狙えない印・供の狙える印・家の外へ押し出しは同じ（揃った時に当てる）。?k1212om=0 で前
    const OM_Q = !(typeof location !== 'undefined' && /[?&]k1212om=0(&|$)/.test(location.search));
    const fix = (g) => {
      for (const u of g.units) u.noTarget = u.type === 'busho';
      // 11/16 クラウドす（K168）：溝尾茂朝の備の端の者が門前の町家の中に立っていた。家の外へ押し出す
      for (const u of g.units) for (let k = 0; k < 8 && rt.army.solidBlocked(u, u.pos.x, u.pos.z); k++) rt.army.collide(u, 0.1);
    };
    [['明智光忠', -12], ['藤田伝五', 0], ['溝尾茂朝', 12]].forEach(([n, dz]) => {
      const g = evPerson(rt, 1, n, { x: gx + 10, z: gz + dz }, -Math.PI / 2, { guard: 3, ash: 4, aggro: 0, calm: true, g: { faction: 'akechi', flag: 'akechi', ...(OM_Q ? { queue: fix } : {}) } });
      g.stay = true; g.aggro = 5;
      if (K1219OM) g.dmgMultPlayer = 0.5;   // 12/19 下の印と同じ（供の侍が本人へ当てる刃を段の寄せ手と同じ半分に）
      fix(g);
    });
    K.say(rt, '小姓', '門の外に桔梗の旗がいくつも……　光秀の一門衆じゃ', 3.5);
  }
  // 12/19 07:35 UTC クラウド本能寺の持ち主（act bot 0727 356秒 omote で倒れ：表庭の口 (-43,57) で、門の段から入った『明智の大手』（侍四・足軽十四）と
  //   一門衆の『藤田伝五』の供の侍に六秒で命110→9＝段の寄せ手（刃 0.5）でなく門の段の刃のままの組に囲まれた）：回廊の段（kairo.js）と同じく、
  //   段に入る時に本人の三十歩の内に居る明智の組の刃を段の寄せ手と同じ 0.5 に揃える（数は変えない）。?k1219om=0 で前
  if (K1219OM) {
    const me = rt.player.u;
    for (const g of rt.army.groups || []) {
      if (!g || g.team === me.team || !g.units?.some((u) => u.alive)) continue;
      const c = g.center ? g.center() : g.anchor;
      if (!c || Math.hypot(c.x - me.pos.x, c.z - me.pos.z) > 30) continue;
      g.dmg0 = Math.min(g.dmg0 ?? g.dmgMult ?? 1, 0.5); g.dmgMult = Math.min(g.dmgMult ?? 1, 0.5);
      if (g.dmgMultPlayer != null) g.dmgMultPlayer = Math.min(g.dmgMultPlayer, 0.5);
    }
  }
  k15Scenes(rt, [
    [1, () => K.say(rt, '森蘭丸', '上様が退かれるまで、この庭を一歩も通すな！', 3.5)],
  ], () => k15Go(rt, 'om-niwa', at, 5, '表庭で、森蘭丸と踏み止まれ', '表庭', () => {
    const w1 = K.akechi(rt, '塀を越えた明智勢', [[gx - 2, gz - 10], [at.x + 4, at.z]], [K.uS(1), K.uA(3)], { entered: true, player: true, dmg: 0.5 });
    K.say(rt, '小姓', '塀を越えて来たぞ！', 3);
    k15Track(rt, w1, '塀を越えた明智勢', { sec: 22, reward: '表庭で塀を越えた明智勢を討った' }, () => k15Scenes(rt, [
      [1.5, () => {
        // 門の守りで既に弦が切れた時は、再び弓を取ったと知らせない。
        const bow = F.nb?.wpnKind === 'bow';
        rt.banner(bow ? '上様、弓で迎え撃つ' : '上様、槍で迎え撃つ',
          bow ? '小袖のまま縁に立ち、寄せ手へ矢を放つ' : '小袖のまま縁に立ち、槍で寄せ手を迎え撃つ');
      }],
      [3.5, () => K.say(rt, '織田信長', '寄せよ、明智が者ども。この信長が相手じゃ', 4)],
      [3, () => {
        const w2 = K.akechi(rt, '門から入る明智勢', [[gx + 2, gz], [at.x + 3, at.z - 1]], [K.uS(2), K.uA(3)], { entered: true, player: true, dmg: 0.5 });
        K.say(rt, '森蘭丸', '門から次が来る！　槍をそろえよ！', 3);
        // 本から（戦国一統 VOL.29）：庭石と松で見通しが切れ、左右の築地の際から鉄砲＝殺し間。庭の左右から十字に撃つ
        if (K.uG && !F.omoteCross) {
          F.omoteCross = true;
          [-13, 13].forEach((dz) => K.akechi(rt, '築地の際の鉄砲', [[at.x + 6, at.z + dz], [at.x + 4, at.z + dz * 0.8]], [K.uG(2)], { entered: true, player: true, dmg: 0.4 }));
        }
        k15Track(rt, w2, '門から入る明智勢', { sec: 24, reward: '表庭で上様の退く時を稼いだ' }, () => k15Scenes(rt, [
          [1, () => {
            if (F.nb?.alive && F.nb.wpnKind === 'bow') {
              K.nbWeapon(rt, 'spear');
              K.say(rt, '織田信長', '弦が切れた。……槍を持て！', 3.5);
            } else K.say(rt, '織田信長', '槍をそろえよ。寄せ手を奥へ通すな！', 3.5);
          }],
          [3.5, () => {
            // 三の波：鉄砲の煙の向こうから、門の口を破った明智の侍衆
            const w3 = K.akechi(rt, '門を押し破る明智の侍', [[gx + 1, gz + 3], [at.x + 3, at.z + 1]], [K.uS(3), K.uA(1)], { entered: true, player: true, dmg: 0.5 });
            K.say(rt, '小姓', '侍衆が押し入ったぞ！', 3);
            k15Track(rt, w3, '明智の侍衆', { sec: 22, reward: '表庭で明智の侍衆を押し返した' }, () => k15Scenes(rt, [
              [1, () => K.say(rt, '森蘭丸', '上様、本堂へ！　ここは我らが', 3.5)],
              [3.5, () => {}],
            ], done, stop));
          }],
        ], null, stop));
      }],
    ], null, stop));
  }, { limit: 25, nearSec: 3 }), stop);   // 11/21 クラウド kaito2（act bot：表庭の印の八歩手前で斬り合い続け、二十五秒の上限まで何も起きなかった）：十歩の内に三秒いれば着いた事に（回廊の段と同じ）   // 11/18 持ち主 クラウド（長さ・段4 が330〜460秒）：表庭の三つの波の守る長さ 60/70/60→40/45/40秒（数と重さはそのまま）
  // 11/18 09:20 持ち主 クラウド（act bot 0911：表庭の段が183秒・戦が1260秒の時切れ）：守る長さ 40/45/40→30/32/30秒・歩く上限 40→25秒（数と重さはそのまま）
  // 11/18 20:50 持ち主 クラウド（act bot 2020：門が破れてから表庭の段が85秒）：守る長さ 30/32/30→22/24/22秒（数と重さはそのまま）
}
