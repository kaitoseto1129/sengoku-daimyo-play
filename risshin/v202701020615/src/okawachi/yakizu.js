// ======================================================================
// 大河内城 E-01「藤吉郎の矢傷」（docs/requirements/大河内城の戦い_要件定義書.md 5章・K1756-86「藤吉郎の矢傷が字だけ」）12/30 クラウド aimi
// 史実：永禄十二年八月、阿坂城攻めで木下藤吉郎が手傷を負った（『信長公記』巻二「阿坂の城退治の事」）。
// 新しい段・札・台詞は足さない。阿坂の段の中で、坂の口に来た藤吉郎が矢を受けて片膝をつき、手の者三人に囲まれて足を引きずり陣へ下がるだけ。
// 膝つきは今ある「崩れて膝をつく」動き（u.stagger）を六秒、引きずる足は今ある手傷の歩き（army_anim.js の limpK＝命が三割を切った兵）。敵の的・味方の戦いの数には入れない。?k1756oky=0 で無し
// ======================================================================
import { allyGroup } from '../bhelp.js';
export const YAKIZU = !/[?&]k1756oky=0(&|$)/.test(globalThis.location?.search || '');
const SPOT = { x: 24, z: 60 };                      // 阿坂への道の口の外の平ら（切岸の帯 x20〜42・z40〜54 の南）
const BORN = [[20, 124], [44, 118], [0, 128]];      // 南の平場の奥（東の堀 x58〜60 より西）
const BACK = [[4, 64]];                             // 陣

export function start(rt, dress) {
  if (!YAKIZU || rt._okYakizu) return;
  // flags でなく rt に置く（記録から続けた時に、組の無い抜け殻が戻らないように）
  const S = rt._okYakizu = { k: -1, t: 0, i: 0, n: 0 };
  S.dress = dress;
}
// b_okawachi.js の update から毎コマ（四人の行き先は、毎コマ渡さないと兵の判断に書き戻される）
export function yakizuTick(rt, dt) {
  const S = rt._okYakizu;
  if (!S || S.k > 4 || rt.ended || rt.over || (S.g && !S.g.count)) return;
  S.t += dt || 0;
  if (S.k >= 0) tick(rt, S, S.g, dt || 0); else if ((S.n += dt || 0) > 0.5) { S.n = 0; born(rt, S, S.dress); }
}
// 本人が坂の口へ向かい、平場の奥が 80m より遠く（霧の外）なった時に立てる。目の前には湧かせない
function born(rt, S, dress) {
  const P = rt.player.u.pos;
  if (S.hit || S.t > 60) { S.k = 9; return; }
  const b = BORN.find((q) => Math.hypot(q[0] - P.x, q[1] - P.z) > 80 && rt.world.walkable(q[0], q[1]));
  if (!b) return;
  const L = dress([{ type: 'busho', n: 1, o: { name: '木下藤吉郎', invuln: true, horse: false, hat: 'kabuto_m', haori: 0x6a4a1c } }, { type: 'ashigaru', n: 3, o: { invuln: true } }]);
  L[0].o.flag = null;   // 将は背に足軽の指物を差さない
  const g = S.g = allyGroup(rt, { name: '木下藤吉郎の手', faction: 'oda', fixed: true, fullStrength: true, capKeep: 4, anchor: { x: b[0], z: b[1] }, facing: Math.PI, width: 3, order: 'move', aggro: 0, seekRange: 0, noRout: true, speed: 3.6 },
    L);
  g.dest = { x: SPOT.x, z: SPOT.z }; g._okYose = g.stay = g.stayFirm = g.histStay = g.noGuard = g.peaceful = g.civ = g.noMemCut = g.noSleepFar = g.keepOnWin = true; g.fire = false;
  g.units.forEach((u) => { u.noTarget = true; u.civ = true; });
  S.k = 0;
}
// 阿坂の段の終わり（使番「藤吉郎殿が矢傷を負われ」）で呼ぶ
export function hit(rt) { const S = rt._okYakizu; if (S && S.k < 2) S.hit = true; }

const to = (u, x, z) => { const q = u._okYk || (u._okYk = { x: 0, z: 0 }); q.x = x; q.z = z; return q; };
const OFF = [[0, 0], [1.1, 0.2], [-1.1, 0.2], [0.3, 1.5]];   // 藤吉郎の左右と背に付く足軽
function tick(rt, S, g, dt) {
  const us = S.us || (S.us = [...g.units].sort((a, b) => (b.name === '木下藤吉郎') - (a.name === '木下藤吉郎')));
  const k = us[0], c = k.pos, near = (x, z, r) => Math.hypot(c.x - x, c.z - z) < r;
  if (S.k === 0 && (S.hit || near(SPOT.x, SPOT.z, 4))) { S.k = 1; S.t = 0; S.x = c.x; S.z = c.z; }
  // 本人の画面の中で受けさせる（よそを向いている間は二十秒まで待つ）
  if (S.k === 1 && S.hit && S.t > 0.5 && ((!k.offscreen && near(rt.player.u.pos.x, rt.player.u.pos.z, 28)) || (S.w = (S.w || 0) + dt) > 20)) {
    S.k = 2; S.t = 0; S.x = c.x; S.z = c.z;
    k.hit = { kind: 'recoil', t: 0, dur: 0.5, from: 'front', side: 1, part: 'torso', res: 'hit', heavy: true, wkind: 'arrow', severity: 1, amp: 1 };
  }
  if (S.k === 2 && S.t > 6) { S.k = 3; S.t = 0; }
  if (S.k === 3) {
    const q = BACK[S.i];
    if (near(q[0], q[1], 3)) S.i++;
    if (S.i >= BACK.length || S.t > 90) { S.k = 4; S.x = c.x; S.z = c.z; }
    else { S.x = q[0]; S.z = q[1]; }
  }
  if (S.k < 1) return;
  // 岩屋の手負い（b_s04_iwaya.js teoiTick）と同じ：組の判断を切り、一人ずつ行き先を渡す
  g.noAI = g.noAIFirm = g.stayFirm = g.histStay = g.keepOnWin = true; g.fire = false; g.order = 'hold'; g.dest = g.path = null;
  g.anchor = S.at || (S.at = { x: 0, z: 0 }), g.anchor.x = c.x, g.anchor.z = c.z;
  if (S.k === 2 && S.t > 0.35) k.stagger = 1;   // 人の体はよろめきの値で膝をつく（humans_animate.js の kneelK）
  if (S.k >= 2) k.hp = Math.min(k.hp, k.maxHp * 0.2);
  for (let i = 0; i < us.length; i++) {
    const u = us[i], o = OFF[i % 4]; if (!u.alive) continue;
    u.target = null; u.atk = null; u.fleeing = false;
    const x = i ? c.x + o[0] : S.x, z = i ? c.z + o[1] : S.z;
    u.moveTo = Math.hypot(x - u.pos.x, z - u.pos.z) > (i ? 0.7 : 0.9) ? to(u, x, z) : null;
  }
}
