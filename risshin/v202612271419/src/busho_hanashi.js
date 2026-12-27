// ======================================================================
// 武将が本人へ話しかける（kaito 12/09「主人公が武将の近くに行ったら（自分が侍大将以上の時）主人公見て会話するように　おい首に」）
//   本人が侍大将以上（G.rank 4 以上・殿）の時、味方の名のある将（busho）の 6m 内へ寄ると、
//   その将が本人の方へ向き直り、戦に合う一言をかける。字の説明・選ぶ画面は足さない（台詞は rt.say の門をそのまま通す）。
//   一人の将は一戦に一度・話しかけは二十秒に一度まで。将のまわり 14m に敵がいる・斬り合い中・逃げている時は話さない。
//   関ヶ原（k06）の東軍の将はその人の一言（史実・docs/books/sekigahara_neta.md）。名の無い将・ほかの戦は場の一言。
//   「おい首に」は途切れているので、首尾を問う・首を褒める一言で受けた。
//   向き直りは units の turn に一行（army_think.js：u._talkUntil の間は本人の方へ）。?bhanashi=0 で前（話さない・向かない）。
// 入れ方：battle.js の update で毎コマ tick(rt, dt)。
// ======================================================================
const OFF = typeof location !== 'undefined' && /[?&]bhanashi=0(&|$)/.test(location.search);
const NEAR = 6;        // 本人がこの内に来たら
const FOE_R = 14;      // 将のまわりに敵がいる間は話さない
const GAP = 20;        // 話しかけの間（秒）
const FACE = 5;        // 向き直っている時間（秒）

// 関ヶ原の東軍の将の一言（その人の逸話から。一人に二つ：まだ首の無い時・首を挙げた後）
const LINES = {
  '徳川家康': ['おう、よう参った。松尾山はまだ動かぬか……', '首を挙げたか。だが天下分け目じゃ、まだ気を抜くな'],
  '井伊直政': ['おう、来たか。先陣は我らが取る。遅れるでないぞ', '首を挙げたか。井伊の赤備えに恥じぬ働きじゃ'],
  '松平忠吉': ['舅殿の後ろに付いて参る。そなたも離れるな', '見事な首じゃ。父上にもお伝えしよう'],
  '本多忠勝': ['わしは五十余度の戦で傷一つ負うておらぬ。そなたも死ぬなよ', '良い首じゃ。だが首に構うて槍を鈍らせるな'],
  '福島正則': ['先陣は福島の物じゃ。井伊に抜け駆けされて腹が立つわ', 'おい、首を挙げたか。宇喜多の首はわしが貰うぞ'],
  '黒田長政': ['三成の首はわしが取る。笹尾山から目を離すな', '首尾は上々じゃな。父上に良い土産ができる'],
  '細川忠興': ['石田の首はわしが挙げる。玉の仇じゃ', 'その首、見事じゃ。次は笹尾山ぞ'],
  '藤堂高虎': ['山の上の脇坂らには話を付けてある。もうじき動くぞ', '首を挙げたか。大谷の陣はもう持たぬ'],
  '京極高知': ['藤堂殿と共に大谷へ当たる。そなたも続け', '良い働きじゃ。大谷の陣が揺れておる'],
  '加藤嘉明': ['賤ヶ岳の槍はまだ錆びておらぬ。石田を討つぞ', '首を挙げたか。わしも負けてはおれぬ'],
  '田中吉政': ['三成とは古い縁じゃが、捕らえるのはわしの役よ', '見事な首じゃ。笹尾山へ詰めるぞ'],
  '金森長近': ['年寄りじゃが、まだ馬には乗れる。若い者に後れは取らぬ', '良い首じゃ。わしの若い頃を見るようじゃ'],
  '筒井定次': ['大和の者どもは後ろにおる。そなたは前を頼む', '首を挙げたか。その意気じゃ'],
  '寺沢広高': ['小西の陣が近い。鉄砲に気を付けよ', '良い首じゃ。小西の陣はもう揺れておる'],
  '生駒一正': ['讃岐の者ども、ここで手柄を立てるぞ', 'その首、見事じゃ'],
  '織田有楽': ['兄上の頃の戦を思い出すわ。そなたも気張れ', '首を挙げたか。茶の席の話の種ができた'],
  '有馬豊氏': ['南宮山の毛利はまだ動かぬ。今のうちじゃ', '見事な首じゃ'],
  '山内一豊': ['南宮山の押さえはわしらに任せよ', '良い働きじゃ。千代に話してやろう'],
  '浅野幸長': ['南宮山の吉川は動かぬと聞く。前を頼むぞ', '首を挙げたか。見事じゃ'],
  '池田輝政': ['南宮山の押さえじゃ。こちらは任せよ', 'その首、見事じゃ'],
};
// 場の一言（名の無い将・ほかの戦）
const PLAIN = ['おい、首尾はどうじゃ', 'よう来た。ここは我らが支える。そなたは前へ', '敵はまだ崩れぬ。そなたの手の者で横を突け', '持ち場を頼むぞ。崩れたら知らせよ'];
const PLAIN_KILL = ['おい、首を挙げたか。見事じゃ', '良い働きじゃ。この調子で押せ', 'その首、御大将にお見せせよ'];

const alive = (u) => u && u.alive && !u.gone;

function canTalk(rt) {
  const G = rt.G || {};
  return !!(G.lord || (G.rank || 0) >= 4);
}

function pick(rt, P) {
  let best = null, bd = NEAR;
  const S = rt._bhanashi;
  rt.army.forNear(P.pos.x, P.pos.z, NEAR, (u) => {
    if (u.team !== P.team || u.isPlayer || u.type !== 'busho' || !u.name || !alive(u)) return;
    if (u.fleeing || u.woundOut || u.civ || u.atk || u.swing || u.duel || u.isTomo || u.noTalk) return;
    if (u.group?.isPlayerSquad || u.group?.routed || u.group?.hidden || u._itsuSwing) return;
    if (S.done.has(u)) return;
    const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
    if (d < bd) { bd = d; best = u; }
  });
  return best;
}

function lineFor(rt, u) {
  const kill = (rt.stats?.kills || 0) > 0;
  const L = LINES[u.name];
  if (L) return L[kill ? 1 : 0];
  const A = kill ? PLAIN_KILL : PLAIN;
  return A[(rt._bhanashi.n++) % A.length];
}

export function tick(rt, dt) {
  if (OFF || rt.over || !rt.army || !rt.player?.u || rt.def?.town || rt.def?.dojo || rt.tut) return;
  const S = rt._bhanashi || (rt._bhanashi = { done: new Set(), next: 8, chk: 0, n: 0, cur: null });
  const P = rt.player.u;
  // 向き直り中：本人の方へ回す（turn の呼ばれない立ち止まりの将も回す）
  const C = S.cur;
  if (C) {
    if (!alive(C.u) || C.u.atk || C.u.fleeing || (rt.t || 0) > C.end) { if (C.u) C.u._talkUntil = 0; S.cur = null; }
    else {
      const h = Math.atan2(P.pos.x - C.u.pos.x, P.pos.z - C.u.pos.z);
      C.u._talkFace = h;
      C.u._talkUntil = (rt.army.time || 0) + 0.5;
      let d = h - C.u.heading; d = Math.atan2(Math.sin(d), Math.cos(d));
      C.u.heading += d * Math.min(1, dt * 4);
      if (!C.said && (rt.t || 0) >= C.sayAt) { C.said = true; rt.say(C.u.name, lineFor(rt, C.u), 3.2); }
    }
  }
  if (S.cur || !canTalk(rt) || !alive(P)) return;
  if ((rt.t || 0) < S.next) return;
  if ((S.chk -= dt) > 0) return;
  S.chk = 0.4;
  const u = pick(rt, P);
  if (!u) return;
  let foe = false;
  rt.army.forNear(u.pos.x, u.pos.z, FOE_R, (o) => { if (!foe && o.alive && o.team !== u.team && !o.civ && !o.fleeing) foe = true; });
  if (foe) return;
  S.done.add(u);
  S.next = (rt.t || 0) + GAP;
  // 向き直ってから（0.6秒）話す
  S.cur = { u, end: (rt.t || 0) + FACE, sayAt: (rt.t || 0) + 0.6, said: false };
}
