// ======================================================================
// 戸次川　④浅瀬の口の殿「島津の侍頭の名乗り」（b_t06_hetsugi.js の④の update から毎コマ）
// 12/12 クラウド 戸次川の持ち主（台帳 12/05 21:45「もっと強い奴と斬り合いたい」：act bot 596秒で討ち取り29・名のある将0）：
//   ④の段に入ってすぐ（北口に着く前から）、新納大膳の手の侍頭（実名は作らない・役目の名だけ）が足軽三人を連れて土手を下り、
//   本人の三十四 m で名乗って一騎打ちを挑む。手取川の上杉の物頭（tedorigawa/monogashira.js）と同じ型。
//   描かずの照らし（12/12）：北口に寄せる島津は日向勢（足軽だけ）で侍がいなかった→侍頭は支度で作り置き（def.reserve）、出る時は置き場から取る（重さ0）。
//   本人が深手（命が四割半を切る）なら挑まない。島津家編 s05（側の入れ替え）では出さない。
// ======================================================================
import { enemyGroup } from './side.js';
export const NAME = '新納の侍頭';
export const RESERVE = { team: 1, faction: 'shimazu', type: 'samurai', o: { name: NAME, keep: true } };
const GS_OLD = typeof location !== 'undefined' && /[?&]k1212gs=0(&|$)/.test(location.search);
const GS2_OLD = typeof location !== 'undefined' && /[?&]k1212gs2=0(&|$)/.test(location.search);
const GS3_OLD = typeof location !== 'undefined' && /[?&]k1226gs3=0(&|$)/.test(location.search);
const GS4_OLD = typeof location !== 'undefined' && /[?&]k1226gs4=0(&|$)/.test(location.search);
const LINE = (nm) => `長宗我部の殿か！　${nm}、この浅瀬で首を貰い受ける！`;

function walk(rt, u, dx, dz, d, stop, sp, dt) {
  if (d <= stop || !(dt > 0)) return;
  const k = Math.min(d - stop, sp * dt) / d;
  u.pos.x += dx * k; u.pos.z += dz * k;
  rt.army.collide?.(u, dt);
  u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
  u.heading = Math.atan2(dx, dz);
}

export function update(rt, dt = 0) {
  const F = rt.flags, S = F.s4, P = rt.player?.u, A = rt.army;
  if (!S || !P || rt.def?.sideFlip) return;
  const G = S.gashira || (S.gashira = {});
  // 12/12 17:40 持ち主（act bot --mobile 1728 の二戦目：勝負が解けた後の侍頭を、本人の二 m 横で味方が討ち取った＝名のある将 本人0／味方1）
  //   →侍頭が本人の二十五 m 内にいる間は、勝負の後も本人でない者の傷を受けない（遠くでは一割五分のまま）。?k1212gs2=0 で前
  { const v = G.u; if (v && !GS_OLD && !GS2_OLD && v.alive && !v.gone) v.takeNonPlayer = Math.hypot(v.pos.x - P.pos.x, v.pos.z - P.pos.z) < 25 ? 0 : 0.15; }
  // 12/26 08時 UTC クラウド 戸次川の持ち主（act bot --mobile 0811 の一遊び目：名乗りの後に勝負が解けた侍頭を、本人の四十七 m 先で味方が討ち取った＝名のある将 本人0／味方1）：
  //   二十五 m の外は一割五分の傷が通り、失血と重なって本人の居ない所で討たれていた。岩石城の芥田（gan8）と同じく、本人が四十 m より遠い間は mustLive
  //   （本人でない者の刃と失血では手傷で退く・共通の道）、四十 m 内なら元どおり本人が討てる（兵の数・強さは同じ）。?k1226gs3=0 で前
  // 12/26 09:30 UTC 同（act bot 0912：本人の三十一 m 先で味方が討った）：二十五〜四十 m は一割五分の傷が通るのに mustLive でなかった。境を二十五 m（傷が通り始める所）に揃える。?k1226gs4=0 で四十 m
  { const v = G.u; if (v && !GS3_OLD && v.alive && !v.gone) { const far = Math.hypot(v.pos.x - P.pos.x, v.pos.z - P.pos.z) > (GS4_OLD ? 40 : 25);
    if (far && !v.mustLive) { v.mustLive = true; v._gs3Live = true; } else if (!far && v._gs3Live) { v.mustLive = false; v._gs3Live = false; } } }
  if (G.done) return;
  const u = G.u;
  const stop = () => {
    G.done = true;
    if (u) { u.duelOpponent = false; if (!G.on) u.noTarget = false; const g = u.group; if (g && g.focus === P) g.focus = null; }
  };
  if (!u) {
    if (S.go || A.duel || !P.alive || P.hp < P.maxHp * 0.45 || F.ending || rt.over) return;
    // 北口の北（島津の来る側）三十五 m の土手から下りる
    const at = { x: P.pos.x + 4, z: P.pos.z - 35 };
    // 12/12 07時の描かずの照らし：共通の湧き（K712）が百十 m 先へ押し、北口に着いても八十 m 以上離れたまま渡る下知になり名乗れなかった（味方に打たれ命も半分）。
    //   名乗って出る侍頭はその場の土手から下りるのが筋なので k712here（伏せの三組と同じ）
    const g = enemyGroup(rt, { k712here: true, faction: 'shimazu', name: '新納大膳の手', anchor: at, facing: 0, width: 3, formation: 'line', noRout: true,
      morale: 100, dmgMult: 0.85, order: 'attack', aggro: 20, seekRange: 50, speed: 4.4 },
    [{ type: 'samurai', n: 1, o: { name: NAME, keep: true } }, { type: 'ashigaru', n: 3, o: { flagScale: 1 } }]);
    g.mon = 'shimazu'; F.foes?.push(g);
    const v = g.units.find((x) => x.name === NAME);
    if (!v) { G.done = true; return; }
    G.u = v; G.t0 = rt.t;
    // 12/12 07時の照らし：k712here で四十 m に立てると、寄る間に味方の列に囲まれ、名乗る前に討たれた（命 150→0・四秒）。名乗るまでは狙わせない（一騎打ちの始めで duelStart が外す）
    v.noTarget = true;
    // 12/12 16時 持ち主（act bot --mobile 二戦目 824秒：名乗った侍頭を本人の十四 m 横で味方が討ち取り、一騎打ちの手柄が本人に残らなかった）→本人でない者の傷は一割五分に（共通の takeNonPlayer・今福の守将と同じ）。?k1212gs=0 で前
    if (!GS_OLD) v.takeNonPlayer = 0.15;
    v.namedFoe = true;   // 12/12 持ち主：bot の「名のある将 本人」の数えに入れる（playbot は busho・物頭だけ数えていた）
    // 並の侍の倍ほど（手取川の物頭と同じ）。この戦の名のある島津の命三倍（_shzBuff）は掛けない（描かずの照らし：四百五十で六十秒の勝負でも討てず、④が長引いた）
    v._shzBuff = true; v.hp = v.maxHp = Math.max(v.maxHp, 150);
    g.focus = P;
    if (g.anchor) { g.anchor.x = P.pos.x; g.anchor.z = P.pos.z; }
    rt.say('手勢の侍', '殿、名のある侍が寄せて来まする！', 2.4);
    return;
  }
  if (!u.alive || u.fleeing || u.woundOut || !u.group || u.group.routed || !P.alive || F.ending || rt.over) { stop(); return; }
  const g = u.group;
  const dx = P.pos.x - u.pos.x, dz = P.pos.z - u.pos.z, d = Math.hypot(dx, dz);
  if (G.on) {
    // 勝負が済めば（討つ・離れる）終わり。渡る下知の後に本人が離れた時・六十秒で付かない時は解く
    if (!A.duel || A.duel.foe !== u) { stop(); return; }
    if ((S.go && d > 24) || rt.t - G.on > 40) { A.duelEnd(false, ''); stop(); return; }
    g.focus = P; u.target = P;
    // 描かずの照らし（12/12）：侍頭は北口の三十二 m で味方の列に止まり、寄れなかった。勝負の間は侍頭だけ本人の六 m まで歩ませる（手取川の物頭と同じ）
    walk(rt, u, dx, dz, d, 6, 2.4, dt);
    return;
  }
  // 12/12 14:40 持ち主（描かずの _hetsugi_gashira_probe：出た六秒後、寄る間に本人の命が 65→45 と一瞬四割半を切っただけで勝負を取りやめ、
  //   侍頭は名乗らずに四十〜八十 m を彷徨い味方に討たれた）→出た後は、深手（命が四分の一を切る）の時だけ取りやめる。出る前の四割半の決まりはそのまま。?k1212gs=0 で前
  if (rt.t - G.t0 > (GS_OLD ? 75 : 110) || (S.go && d > 40) || P.hp < P.maxHp * (GS_OLD ? 0.45 : 0.25)) { stop(); return; }
  g.focus = P;
  if (g.anchor) { g.anchor.x = P.pos.x; g.anchor.z = P.pos.z; }
  if (!u.target) u.target = P;
  // 描かずの照らし（12/12）：出る所は共通の湧きの決まりで本人の百十 m 先になり、北口に着いてから出すと隊の歩みでは四十秒で寄り切れなかった（125→72 m）。段の始めに出し、侍頭は先頭を切って駆ける。七十五秒で寄れなければやめる
  // 12/12 15:20 持ち主（描かずの _hetsugi_gashira_probe・一秒ごとの位置）：本人が北口の辺りを秒速四〜五 m で駆け回ると、侍頭は隊の歩み（持ち場へ戻る足）に
  //   打ち消されて実の速さ秒速二 m ほどしか出ず、四十〜九十 m 離れたまま七十五秒が過ぎて取りやめた。四十 m より遠い間は駆け足（秒速六・四 m）で詰め、待つのは百十秒まで。?k1212gs=0 で前
  walk(rt, u, dx, dz, d, 30, (!GS_OLD && d > 40) ? 6.4 : 4.2, dt);
  // 三十四 m で名乗る（間合いは一騎打ちの見せ方と下の歩みが詰める）
  if (d < 34 && !A.duel && A.duelStart && Math.abs((u.pos.y || 0) - (P.pos.y || 0)) < 2.5) {
    G.on = rt.t;
    u.duelOpponent = true; g.noRout = true;
    rt.say(u.name, LINE(u.name), 3.2);
    A.duelStart(u);
  }
}
