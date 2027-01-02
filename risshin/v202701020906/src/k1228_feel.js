// K1729 手応え（kaito 12/27「コンボ・重ね・気持ちよい効果」）：本人の当たり（斬り・突き・撃ち・射）が皆ここを通る。?k1228feel=1 の時だけ効く（既定は切＝前のまま）。
//   紙：docs/specs/tegotae_1228.md。画面に字・印・ボタンは足さない。毎コマの仕事・新しい形・材質は無い（当たった時だけ動く）。
//   ① 連撃の重ね：続けて当てるほど、斬る音・止め・震えが一段ずつ育つ（五段まで）
//   ② 続けざまの討ち取りの重ね：二人目からは重い音、三人目と五人ごとに低い太鼓の一打。一振りで二人以上なら時が一瞬 緩む
//   ③ 討ち取ると、すぐ傍の敵がのけぞって半歩さがる（見た目だけ。攻めの手は止めない＝易しくしない）
//   ④ 撃ち・射の当たり：音・震え・短い止め（前は照準の印だけ）
//   ⑤ 三人続けて討つと、周りの味方が得物を掲げて応える（十五秒に一度まで・声は足さない）
import { sfx } from './audio.js';
import { reduceMotion } from './settings.js';

export const K1228FEEL = typeof location !== 'undefined' && /[?&]k1228feel=1(&|$)/.test(location.search || '');
// 確かめの数え（描かずの通しで読む）
export const feelStat = { chain: 0, chainMax: 0, kill2: 0, kill3: 0, multi: 0, taiko: 0, flinch: 0, ranged: 0, rangedKill: 0, cheer: 0 };
if (K1228FEEL && typeof globalThis !== 'undefined') globalThis.__k1228feel = feelStat;

// ① 斬る音の大きさの倍（当てる前の連撃の数で。一段 8%・四段で頭打ち）
export function feelGain(p) { return K1228FEEL ? 1 + 0.08 * Math.min(4, p.hitChain || 0) : 1; }

// 続けざまの討ち取りを数える（四秒の内）。返すのは今の人数
function killRun(p, now, n) {
  p._feelKN = now - (p._feelKT ?? -99) < 4 ? (p._feelKN || 0) + n : n;
  p._feelKT = now;
  return p._feelKN;
}

// ②③⑤ 討ち取った時の重ね（刃も弾も矢も同じ）
function onKill(p, rt, army, victims, kills) {
  const G = rt.game, u = p.u, now = army.time, run = killRun(p, now, kills);
  /* 太鼓は三人目と、その後は五人ごとだけ（続けて討つ度に鳴ると煩い＝試しの道具で 30 秒に 14 回）。間は重い音 */
  if (run >= 3) { feelStat.kill3++; if (run === 3 || run % 5 === 0) { feelStat.taiko++; sfx('taiko', Math.min(0.5, 0.35 + 0.02 * run)); } else sfx('thud', 0.75); }
  else if (run === 2) { feelStat.kill2++; sfx('thud', 0.75); }
  if (run >= 2 && G.haptic) rt.after(0.16, () => G.haptic('heavy', 1));
  if (kills >= 2) { feelStat.multi++; if (!reduceMotion() && !rt.net) G.slowmo = Math.max(G.slowmo || 0, 0.3); }
  // ③ 傍（三・五m）の敵がのけぞって半歩さがる。六人まで。馬上・構造物・打たれた本人は除く
  let n = 0;
  for (const v of victims) {
    if (!v?.pos || n >= 6) continue;
    army.forNear(v.pos.x, v.pos.z, 3.5, (o) => {
      if (n >= 6 || !o.alive || o.isPlayer || o.isStruct || o.mounted || o.team === u.team || !o.pos || victims.includes(o)) return;
      const dx = o.pos.x - u.pos.x, dz = o.pos.z - u.pos.z, dl = Math.hypot(dx, dz) || 1;
      if (!(o.flinchT > 0)) o.flinchT = 0.3;
      if (o.push) { o.push.x += dx / dl * 0.9; o.push.z += dz / dl * 0.9; }
      n++;
    });
  }
  feelStat.flinch += n;
  // ⑤ 三人続けて討つと、十四m の内の手の空いた味方が得物を掲げ、声で応える
  if (run >= 3 && now - (p._feelCheerT ?? -99) > 15) {
    p._feelCheerT = now;
    const near = [];
    army.forNear(u.pos.x, u.pos.z, 14, (o) => { if (near.length < 12 && o.alive && o.team === u.team && !o.isPlayer && !o.target && !o.atk && !o.woundOut) near.push(o); });
    near.forEach((o, i) => rt.after(0.3 + i * 0.05, () => { if (o.alive && !o.atk) o.cheer = 0.9; }));
    /* 声（shout）は全戦の決まり（K749・肉声の無い叫びは鳴らさない）で鳴らないので足さない＝掲げる動きだけ */
    if (near.length >= 2) feelStat.cheer++;
  }
}

// 刃の当たりの口（player_melee.js resolveHits の終わりから一度）。hits＝{u,res,hurt,killed}
export function feelMelee(p, hits, blocked) {
  if (!K1228FEEL) return;
  const rt = p.rt, G = rt.game, army = rt.army;
  let kills = 0, hurt = 0; const victims = [];
  for (const h of hits) { if (h.hurt) hurt++; if (h.killed) { kills++; victims.push(h.u); } }
  if (!hurt || blocked) return;
  // ① 連撃の重ね：二打目から止めを 6ms ずつ（0.07 秒の頭打ちの内）・三打目から震えを一つ重ねる
  const chain = p.hitChain || 1;
  feelStat.chain++; if (chain > feelStat.chainMax) feelStat.chainMax = chain;
  if (chain >= 2 && !kills) {
    if (!reduceMotion()) G.hitstop = Math.min(0.07, Math.max(G.hitstop || 0, 0.04 + 0.006 * Math.min(5, chain - 1)));
    if (chain >= 3 && G.haptic) G.haptic('heavy', Math.min(1, 0.6 + 0.1 * chain));
  }
  if (kills) onKill(p, rt, army, victims, kills);
}

// 撃ち・射の当たりの口（player_ranged.js の gunResult と矢の当たりから）。arrow＝矢
export function feelRanged(p, victim, res, arrow) {
  if (!K1228FEEL || !victim || (res !== 'hit' && res !== 'armor')) return;
  const rt = p.rt, G = rt.game, army = rt.army, killed = !victim.alive && res === 'hit';
  feelStat.ranged++;
  if (arrow) sfx(res === 'armor' ? 'kin' : 'thunk', 0.9);
  if (killed) {
    feelStat.rangedKill++;
    sfx('playerKill', 0.7);
    if (!reduceMotion()) G.hitstop = Math.min(0.07, Math.max(G.hitstop || 0, 0.05));
    if (G.haptic) G.haptic('kill', 1);
    onKill(p, rt, army, [victim], 1);
  } else {
    if (G.haptic) G.haptic('hit', 0.7);
    if (res === 'hit' && !victim.isStruct && !victim.mounted && !(victim.flinchT > 0)) victim.flinchT = 0.3;
  }
}
