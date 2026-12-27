// ======================================================================
// 本能寺の逸話（renraku 12/09 kaito「本の逸話を居合わせた時の演出として全戦に」・12/10 クラウドか）
//   出所：docs/books/honnoji_yano.md（矢野隆『戦百景 本能寺の変』p.268〜285）。
//   「弥助：頭一つ高い。鉄芯入りの重い手槍を振り回し、周りに誰も近づけない」「肩から脇腹を斬られても止まらず、
//    小姓に何か告げられて信長のそばへ戻る」。本の覚え書きの「出すなら脇の一人として」に合わせ、任務にしない・字の札も出さない。
//   史実（イエズス会の年報）では弥助は本能寺の後に二条へ移り信忠の下で戦った＝二条の段の「本能寺から弥助殿も駆け付けた」（b_honnoji.js）へつながる。
//   表庭の段（omote.js）に本人が居合わせた時だけ一度：
//   ① 本堂の側から弥助が駆け出て、本人の脇で手槍を振るう。弥助の槍の届く内（二・八m）に寄った名の無い寄せ手は押し返される。
//   ② 表庭の段が済むと、小姓が「上様がお呼びじゃ」と告げ、弥助は本堂へ駆け戻って場を去る（討たれた扱いにしない）。
//   見た目は今ある侍の形のまま（形・色・大きさは変えない・kaito 12/06）。?hnitsu=0 で前（起きない）。
// 入れ方：b_honnoji.js の update で tick(rt, K)。K は本体の say（honnoSay）。
// ======================================================================
import { evPerson, evRemove, evRemoveUnseen } from '../b_ev6.js';
import { PT } from '../honno_tera.js';

const OFF = typeof location !== 'undefined' && /[?&]hnitsu=0(&|$)/.test(location.search);
const NEAR = 40;       // 本人が表庭のこの内に居合わせた時
const REACH = 2.8;     // 重い手槍の届く内
const YS = !(typeof location !== 'undefined' && /[?&]k1219ys=0(&|$)/.test(location.search));
const YS2 = YS && !(typeof location !== 'undefined' && /[?&]k1219ys2=0(&|$)/.test(location.search));
const YW = !(typeof location !== 'undefined' && /[?&]k1226yw=0(&|$)/.test(location.search));
const GATE_X = -33;    // 表門（x -31）の内の際。これより東は門の口と築地の外
const alive = (u) => u && u.alive && !u.gone;

export function tick(rt, K) {
  if (OFF || rt.over || rt.G?.lord) return;
  const F = rt.flags, me = rt.player?.u;
  if (!alive(me)) return;
  if ((F._hnItsuT || 0) > rt.t) return;
  F._hnItsuT = rt.t + 0.5;
  const S = F.hnYasuke || (F.hnYasuke = { ph: 0 });
  if (S.ph === 0) {
    if (F.k15stage !== 'omote' || F.omoteDone) return;
    if (Math.hypot(me.pos.x - PT.omote.x, me.pos.z - PT.omote.z) > NEAR) return;
    S.ph = 1; S.t0 = rt.t;
    // 本堂の側（表庭の西）から出る。門（東）を向く
    S.g = evPerson(rt, 0, '弥助', { x: PT.omote.x - 6, z: PT.omote.z - 1 }, Math.PI / 2, { type: 'samurai', aggro: 6, gname: '弥助' });
    S.u = S.g.units[0];
    if (S.u) { S.u.noTarget = false; S.u.weapon = S.u.weapon || 'spear'; }
    S.g.order = 'hold'; S.g.anchor = { x: PT.omote.x - 1, z: PT.omote.z - 2 }; S.g.seekRange = 6;
    // 12/25 18:20 UTC クラウド本能寺の持ち主（act bot 1629・1758・1804・1813 の止まり：弥助が 311〜331秒に持ち場 (-41,45) で ord=attack・行き先無しのまま立つ）：
    //   罠で 274秒に一緒に突っ込む（ally_charge.js）が弥助の組の hold を attack に替えていた（敵は塀と門の向こうで行き先が無い）。弥助は表庭の持ち場の守り＝
    //   建物の中の守りと同じく、一緒に突っ込ませない（槍の届く内の寄せ手は下の①で押し返す）。?k1225yh=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k1225yh=0(&|$)/.test(location.search))) S.g.interiorHold = true;
    K.say(rt, '小姓', '弥助殿じゃ！　上様の御前から加勢に来たぞ', 3.2);
    rt.after(3.6, () => { if (S.ph === 1 && alive(S.u)) K.say(rt, '弥助', '寄るな。この槍の届く内へは、一人も通さぬ', 3.4); }, true);
    return;
  }
  if (S.ph === 1) {
    const y = S.u;
    if (!alive(y)) { S.ph = 9; return; }
    // 12/19 クラウド本能寺の持ち主（act bot 0442 290秒・0449 275秒★「兵が一息で飛んだ」：弥助が寄せ手を追って表門から東の通り (17,-6)・(50,13) まで出て、
    //   寺の留め（honnoKeepIn）に築地の内 (-36,-4) へ一息に置き直された）：弥助は表庭の脇の人。持ち場から十m 離れたか築地の外へ出かけたら、追うのをやめて持ち場へ歩いて戻る。?k1219ys=0 で前
    if (YS && (Math.hypot(y.pos.x - S.g.anchor.x, y.pos.z - S.g.anchor.z) > 10 || y.pos.x > GATE_X)) {
      y.target = null; y.atk = null; y.moveTo = { x: S.g.anchor.x, z: S.g.anchor.z }; y.aiT = 2; S.g.focus = null;
      // 12/19 05:50 クラウド本能寺の持ち主（act bot 0538-2 269秒★ 弥助がまた東の通り (18,14) まで出て (-37,15) へ一息に飛んだ）：
      //   戻る間は寄せ手を拾わない（組の aggro・seekRange を0に。考えが拾い直して追い出していた）。持ち場の四m 内に戻れば元へ
      if (YS2 && S.aggro0 == null) { S.aggro0 = S.g.aggro; S.seek0 = S.g.seekRange; S.g.aggro = 0; S.g.seekRange = 0; }
    } else if (YS2 && S.aggro0 != null && Math.hypot(y.pos.x - S.g.anchor.x, y.pos.z - S.g.anchor.z) < 4) {
      S.g.aggro = S.aggro0; S.g.seekRange = S.seek0; S.aggro0 = null;
    }
    // 12/26 19:55 UTC クラウド本能寺の持ち主（act bot --mobile 1949 289秒★『行き先があるのに20秒動かない兵』：弥助が表庭 (-44,52) で ord=attack・
    //   行き先 (-53,67)（本堂の北の塀の向こうの寄せ手）のまま隊速0で二十秒立った＝持ち場から十m の内なので上の戻しに掛からない）：
    //   組が攻めの下知で、狙いが塀の向こうか三m より遠いまま六秒動かなければ、狙いを手放して持ち場の守り（hold）へ歩いて戻す。兵の数・出し入れは触らない。?k1226yw=0 で前
    if (YW) {
      const tg = y.target, far = !tg || !alive(tg) || !tg.pos || Math.hypot(tg.pos.x - y.pos.x, tg.pos.z - y.pos.z) > 3 || rt.army.wallBetween?.(y.pos, -1, tg.pos);
      if (S.g.order === 'attack' && far && !y.atk && !y.swing) {
        const w = S.yw || (S.yw = { x: y.pos.x, z: y.pos.z, t: rt.t });
        if (Math.hypot(y.pos.x - w.x, y.pos.z - w.z) > 1) { w.x = y.pos.x; w.z = y.pos.z; w.t = rt.t; }
        else if (rt.t - w.t > 6) {
          S.g.order = 'hold'; S.g.focus = null; S.g.dest = null;
          y.target = null; y.atk = null; y.moveTo = Math.hypot(y.pos.x - S.g.anchor.x, y.pos.z - S.g.anchor.z) > 1.5 ? { x: S.g.anchor.x, z: S.g.anchor.z } : null; y.aiT = 2;
          w.t = rt.t;
        }
      } else S.yw = null;
    }
    // ① 槍の届く内に寄った名の無い寄せ手を押し返す（周りに誰も近づけない）
    let n = 0;
    for (const o of rt.army.units) {
      if (!alive(o) || o.team === y.team || o.fleeing || o.isStruct || o.noTarget || o.name || o.type === 'busho') continue;
      const dx = o.pos.x - y.pos.x, dz = o.pos.z - y.pos.z, d = Math.hypot(dx, dz);
      if (d > REACH || Math.abs(o.pos.y - y.pos.y) > 2) continue;
      const l = d || 1;
      if (o.push) { o.push.x += dx / l * 3.5; o.push.z += dz / l * 3.5; }
      if (++n >= 3) break;
    }
    if (n >= 2 && !S.said2 && rt.t - S.t0 > 10) {
      S.said2 = true;
      K.say(rt, '小姓', '弥助殿の槍の内には、誰も寄れぬ……！', 3);
    }
    // ② 表庭の段が済んだら、小姓に告げられて上様のそばへ戻る
    if (F.omoteDone || (F.k15stage && F.k15stage !== 'omote')) {
      S.ph = 2;
      K.say(rt, '小姓', '弥助殿、上様がお呼びじゃ。おそばへ！', 3);
      rt.after(3.2, () => {
        if (!alive(y)) return;
        K.say(rt, '弥助', '心得た', 2.2);
        S.g.order = 'move'; S.g.anchor = { x: -55, z: 44 }; S.g.dest = { x: -55, z: 44 }; S.g.aggro = 0;
        y.target = null; y.moveTo = { x: -55, z: 44 };
        rt.after(7, () => { evRemoveUnseen(rt, S.g); S.ph = 9; }, true);   // 12/25 映っている間は消さない（K1225EV）
      }, true);
    }
  }
}
