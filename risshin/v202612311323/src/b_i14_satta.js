// 今川家編 十四戦目「薩埵峠の戦い」（永禄十一年〔1568〕十二月・駿河国 薩埵峠）。軽い型・K647（docs/house_imagawa.md ⑥）
//   史実：武田信玄が駿河へ攻め入り、今川氏真は薩埵峠で迎え撃とうとした。だが今川の重臣が次々に武田へ寝返り、軍は戦わずに崩れ、氏真は駿府を捨てて掛川城へ逃れた（『甲陽軍鑑』B・静岡市の解説 C）。
//   帯が切れる戦。峠で武田の先手を止め、崩れた軍の殿として駿府の方へ退く。
import { uS, uA, uB, uG, busho } from './light_battle.js';
import { gauss } from './bhelp.js';
import { imagawaBattle, IMAGAWA, TAKEDA } from './b_i_common.js';
import { wideOf, wideCfg } from './field_wide.js';
import { realCapOf } from './device_tier.js';
import { pruneFar } from './depth_reserve.js';
import { seenSpot } from './spawn_sight.js';

const SPAWN = { x: -170, z: 90 }, TOGE = { x: 0, z: 20 }, HON = { x: -100, z: 60 }, ATO = { x: -150, z: 82 };
const FACE = (3 * Math.PI) / 4;
const W = wideOf('i14_satta');   // K834 共通の倍（field_wide.js）。座標は下の wideCfg で全部広げ、land はここで通す
const height0 = (x, z) => 3 * Math.sin(x * 0.02 + 2) * Math.cos(z * 0.02) + 20 * gauss(x, z, TOGE.x + 20, TOGE.z - 30, 1800) + 12 * gauss(x, z, TOGE.x - 20, TOGE.z + 40, 1400);

const height = (x, z) => height0(x / W, z / W);
// 12/25 K1325（tameshi_1225_f #2）：段4「退く道」の追手が 72m より寄らず、本人は立っただけで〔済〕になった。
//   訳：出所が持ち場から 96〜115m で、歩いて寄る途中で味方の備と組み合って止まる／崩れる。皆崩れれば共通の決まり（守り10秒）で済む。
//   直し（今ある仕組みだけ）：出所を 約69m に寄せ、本人を狙う組（hunt）にして寄せ切るまで崩さない（noRout）。本人がこの段で討つ・当てる
//   （敵が尽きた後は刃を振る）までは段を進めず、150 秒の上限で共通の決まり（守っていなければ負け）。?g1225st4=0 で前
const ST4 = !(typeof location !== 'undefined' && /[?&]g1225st4=0\b/.test(location.search));
const NOKI = { x: -120, z: 70 };   // 段4の持ち場（広げる前の座標）
const st4Did = (rt, C) => (rt.stats?.kills || 0) - (C.k0 || 0) >= 1 || !!C.jibunHit
  || C.swT != null && !C.groups.some((g) => g?.count && !g.routed);
export function st4Gate(rt) {
  const C = rt.flags.dp?.cur, s = C?.s;
  if (!ST4 || s?.kind !== 'hold' || s._g1225 || !C.at || Math.hypot(C.at.x - NOKI.x * W, C.at.z - NOKI.z * W) > 1) return;
  s._g1225 = true;
  const tick = s.tick;
  s.tick = (r, c, ...a) => {
    const fin = tick.call(s, r, c, ...a);
    // 一度も刃を振らず討ってもいない間は「守った秒」を数えない（押されて動くだけで秒がたまり、上限で〔済〕になった）
    if (c.swT == null && !c.jibunHit && (r.stats?.kills || 0) - (c.k0 || 0) < 1) c.inT = 0;
    return fin && st4Did(r, c);
  };
}
const st4 = (o) => (ST4 ? o : {});
// 12/25 K1325 続き：本人が一度も刃を振らないうちに追手が味方に崩し切られ（二隊目は 90m 先で待つ間・歩く間に削られる）、敵の居ないまま 150 秒で負けた
//   （通しの bot 8 回の内 3 回）。まだ斬り合っていない間、寄せる追手が本人の 12m 内に 8 秒居なければ、今ある waves の列へ追手を足し、
//   本人の後ろ 20m（画面の外）から本人の居所へ寄せる（hunt・60 秒は崩れない）。三度まで・本物の兵の上限の内。?g1225st4=0 で前
// 12/25 K1325 続き二：20m の出所は家の編の共通の手（house_dense.js hdFoeBorn・45m 内は離す）で実際は後ろ約 50m に立っていた。携帯の霧（64m）の内なので、
//   湧く順（一コマ二人ずつ）の 0.2 秒の内に振り返ると、何も無かった所へ現れるのが見えた。この地は起き伏しが高さ約 3m で陰が無いので距離で隠す：
//   霧の端の 6m 先（本物の兵は本人から霧の端より先を描かない。units.js）。見えないので後ろに限らず、道の上に味方の居ない向きから寄せる
//   （後ろ寄りは味方の備に当たり、本人へ着く前に崩された）。遠い小さな組を待たせる手（wave_gather.js）には掛けない（待つと間に合わない）。
//   霧の長いパソコン（140m）は距離で隠せないので前のまま。?g1225st4b=0 で前
const ST4B = !(typeof location !== 'undefined' && /[?&]g1225st4b=0\b/.test(location.search));
function st4From(rt, P) {
  const yaw = rt.player.yaw || 0, fog = rt.scene?.fog?.far || 150;
  const at = (a, d) => ({ x: P.pos.x - Math.sin(yaw + a) * d, z: P.pos.z - Math.cos(yaw + a) * d });
  if (!ST4B || fog > 72) return at(0, 20);
  const d = fog + 6, lim = (rt.world?.def?.moveLim || 176) - 12;
  const friends = rt.army.units.filter((u) => u.alive && !u.gone && u !== P && u.team === P.team && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 12);
  let best = at(0, d), bs = -1;
  for (let k = 0; k < 16; k++) {   // 後ろから順に左右へ。道（出所→本人）に味方が一番遠い所
    const q = at((k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8, d);
    // 今の画面に入る向きは取らない（共通の手 hdFoeBorn が画面に入る出所を約 50m へ置き直すため）
    if (Math.abs(q.x) > lim || Math.abs(q.z) > lim || rt.world?.walkable?.(q.x, q.z) === false || seenSpot(rt, q.x, q.z, 10)) continue;
    const vx = q.x - P.pos.x, vz = q.z - P.pos.z;
    let gap = 30;   // 30m 空いていれば足りる（同じなら後ろに近い方）
    for (const u of friends) {
      const t = Math.max(0, Math.min(1, ((u.pos.x - P.pos.x) * vx + (u.pos.z - P.pos.z) * vz) / (d * d)));
      gap = Math.min(gap, Math.hypot(u.pos.x - P.pos.x - vx * t, u.pos.z - P.pos.z - vz * t));
    }
    if (gap > bs) { bs = gap; best = q; }
  }
  return best;
}
export function st4Again(rt) {
  const C = rt.flags.dp?.cur, P = rt.player?.u;
  if (!ST4 || !P?.alive || C?.s?._g1225 !== true || !C.waves) return;
  if (C.st4Old) for (const g of C.groups) if (!C.st4Old.has(g)) g.k781solo = true;
  const el = rt.t - C.t0;
  if (C.swT != null || C.jibunHit || (rt.stats?.kills || 0) - (C.k0 || 0) >= 1 || el < 30 || el > 125 || (C.st4n || 0) >= 3) return;
  const near = C.groups.some((g) => g && !g.routed && g.count && g.units.some((u) => u.alive && !u.gone && !u.fleeing && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 12));
  if (near || C.waves.some((w) => w.st4)) { C.st4Far = null; return; }
  C.st4Far ??= rt.t;
  if (rt.t - C.st4Far < 8 || rt.t - (C.st4At ?? -99) < (C.st4Wait ?? 18)) return;
  const cap = realCapOf(rt.def);
  const alive = () => (rt.army.pendingSpawn || 0) + rt.army.units.reduce((n, u) => n + (u.alive && !u.gone && !u.isPlayer ? 1 : 0), 0);
  const over = alive() + 8 - cap;
  if (over > 0) pruneFar(rt, P, over);   // 遠い名の無い兵を外して席を空ける（共通の手）
  const n = Math.min(8, cap - alive());
  if (n < 4) return;   // 席が無ければ次のコマでもう一度
  const sp = { name: '武田の追手', from: st4From(rt, P), off: { x: P.pos.x - C.at.x, z: P.pos.z - C.at.z },
    list: [uS(1), uA(n - 1)], hunt: true, noRout: 60, ...(ST4B ? { seek: 120 } : {}) };   // seek：行軍は本人の 70m で解けるので、60m のままだとそこで立ち止まる
  C.st4n = (C.st4n || 0) + 1; C.st4At = rt.t; C.st4Far = null;
  // 遠くから寄せた時は着くまで約 30 秒。前の組が道の上に居る間に次を重ねないよう、次までを 27 秒にする
  if (ST4B) { C.st4Old = new Set(C.groups); if (Math.hypot(sp.from.x - P.pos.x, sp.from.z - P.pos.z) > 30) C.st4Wait = 27; }
  C.waves.push({ t: -1e9, st4: true, foes: () => [sp] });
}

export const i14_satta = imagawaBattle(wideCfg(W, {
  id: 'i14_satta',
  date: '永禄十一年（1568）十二月　駿河国 薩埵峠',
  intro: '甲斐の武田信玄が、駿河へ攻め込んで来た。薩埵峠で迎え撃つ。あなたは今川の先手の足軽。',
  history: '永禄十一年（1568）十二月、武田信玄が駿河へ攻め入った。今川氏真は薩埵峠で迎え撃とうとしたが、重臣たちが次々に武田へ寝返り、軍は戦う前に崩れた。氏真は駿府を捨て、遠江の掛川城へ逃れた（『甲陽軍鑑』B・静岡市の解説 C）。',
  sides: { a: { name: '今川の先手', mon: 'imagawa', faction: 'imagawa' }, b: { name: '武田信玄の軍', mon: 'takeda', faction: 'takeda' } },
  force: { a: 15000, b: 12000 }, allyLook: IMAGAWA, foeLook: TAKEDA,
  allyDmg: 0.5, foeDmg: 0.35, friendsSend: 1, minutes: 5,
  // 12/19 クラウドい：K781 左右の翼（sayu_army.js）は、その日先に斬り合った手を先に。物見・守り・殿は動かず二線に立つだけ（?k781sayu=0 で前）
  sayu: {
    first: /今川の先手|先回りの武田の先手|武田の先手|武田の別手|武田の最後の追手|武田の追手/,
    still: (name) => /物見/.test(name),
  },
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: FACE },
  world: { seed: 1568, time: 'day', overcast: true, fogFar: 320 },
  allies: [
    { name: '今川の先手', at: { x: SPAWN.x + 16, z: SPAWN.z - 12 }, face: FACE, list: [busho('庵原忠胤'), uS(3), uA(8)] },
    { name: '氏真様の本隊', at: HON, face: FACE, list: [uS(2), uA(8)] },
    { name: '後ろの備', at: ATO, face: FACE, list: [uS(2), uA(6)] },
  ],
  fade: [{ i: 2, names: ['後ろの備'] }],
  hon: HON, foeFlag: 'takeda', foeFlags: [{ x: TOGE.x + 40, z: TOGE.z - 40 }, { x: TOGE.x + 52, z: TOGE.z - 30 }],
  thin: [1, 2],
  steps: [
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク桶狭間戦記（今川の戦）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('戦う前の寝返り', '薩埵峠で迎える今川の陣から、重臣が次々に離れる')), dur: 9, heal: 0, say: [['庵原忠胤', '峠で武田を止める。ここを抜かれれば、駿府じゃ', 3.4], ['組頭', '帯を見よ。今日は細る。走れ', 3.2]] },
    { kind: 'move', at: TOGE, label: '薩埵峠', obj: '細った帯をたどり、本隊を寄せながら峠へ上る', r: 16, max: 100,
      say: [['組頭', '本隊が来ぬ。走って寄せと伝えよ', 3.2]] },
    { kind: 'hold', at: TOGE, label: '薩埵峠', obj: '峠で武田の先手を受け止める', r: 16, dur: 70,
      title: '武田の先手', sub: '味方の重臣が次々に寝返る',
      say: [['庵原忠胤', '後ろの備が動かぬ……寝返ったか。我らだけでも止めよ', 3.4], ['組頭', '旗が……一本、また一本と消えていく。敵に負けたのではない', 3.6]],
      waves: [
        { t: 6, say: ['武田の侍', '今川は崩れたぞ！　峠を越えよ！'], foes: [{ name: '武田の先手', from: { x: TOGE.x + 36, z: TOGE.z - 30 }, list: [busho('山県昌景', { horse: true }), uS(2), uA(6)] }] },
        { t: 36, say: ['組頭', '横の尾根からも来た！'], foes: [{ name: '武田の別手', from: { x: TOGE.x + 30, z: TOGE.z + 30 }, list: [uS(1), uA(4), uG(1)] }] },
      ], reward: '峠で武田の先手を止めた' },
    { kind: 'move', at: { x: -120, z: 70 }, label: '駿府の方', obj: '崩れた軍の殿として、駿府の方へ退く', r: 18, max: 110,
      say: [['庵原忠胤', '軍は崩れた。退け。若殿を掛川へ落とす時を稼ぐ', 3.4]] },
    // K652② 足した段（11/25 Sanae・史実の流れの続き）
    { kind: 'rest', dur: 8, heal: 0.3, say: [['使番', '瀬名・葛山の衆が武田に寝返った！　軍は総崩れじゃ', 3.2], ['庵原忠胤', 'わしらが殿じゃ。若殿の落ちる間を稼ぐ', 3]] },
    { kind: 'hold', at: NOKI, label: '退く道', obj: '退く道で、武田の追手と寝返った兵を受け止める', r: 16, dur: 70, title: '殿', sub: '寝返った兵が背から来る', ...st4({ limit: 150 }),
      say: [['組頭', '帯は切れておる。ここで固まれ', 3]],
      waves: [
        { t: 3, foes: [{ name: '武田の追手', from: { x: -60, z: 30 }, list: [{ type: 'samurai', n: 1, o: { name: '武田の組頭' } }, uS(2), uA(8)], ...st4({ from: { x: -84, z: 46 }, hunt: true, noRout: 40 }) }] },
        { t: 32, say: ['見張り', '寝返った兵じゃ！　背から来る！'], foes: [{ name: '寝返った兵', from: { x: -170, z: 40 }, list: [uS(1), uA(6)], ...st4({ from: { x: -156, z: 46 }, hunt: true, noRout: 40 }) }] }],
      reward: '退く道で追手を受け止めた' },
    { kind: 'fight', at: { x: -90, z: 40 }, obj: '追手の組頭の手を崩し、追手の足を止める', title: '追手の足', sub: '武田の騎馬が先を行く', max: 120, limit: 120,
      say: [['庵原忠胤', '頭を叩けば、追手は止まる', 3]],
      foes: [{ name: '武田の騎馬', from: { x: -70, z: 20 }, list: [busho('武田の侍大将', { mustLive: false, invuln: false }), { type: 'cavalry', n: 4 }, uS(2), uA(8)] }],
      reward: '武田の追手の足を止めた' },
    { kind: 'move', at: { x: SPAWN.x + 10, z: SPAWN.z - 6 }, label: '駿府への道', obj: '帯をたどり、駿府への道を退く', r: 18, max: 110 },
    // K652② 足した段 二（11/25 Sanae・史実の流れの続き）
    { kind: 'hold', at: { x: SPAWN.x + 10, z: SPAWN.z - 6 }, label: '駿府への道', obj: '駿府への道で、最後に追って来る武田の手を受け止める', r: 16, dur: 60, title: '最後の追手', sub: '駿府はもう近い',
      say: [['庵原忠胤', 'ここを持てば、若殿は掛川へ落ちられる', 3]],
      waves: [
        { t: 3, foes: [{ name: '武田の最後の追手', from: { x: SPAWN.x + 60, z: SPAWN.z - 40 }, list: [{ type: 'samurai', n: 1, o: { name: '武田の侍' } }, uS(3), uA(12)] }] },
        { t: 30, say: ['見張り', '騎馬じゃ！'], foes: [{ name: '武田の騎馬', from: { x: SPAWN.x + 40, z: SPAWN.z - 60 }, list: [{ type: 'cavalry', n: 4 }, uS(1), uA(6)] }] }],
      reward: '最後の追手を受け止めた' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'rest', dur: 8, heal: 0.8, say: [['組頭', '傷を縛れ。息を整えよ', 3]] },
    { kind: 'fight', at: { x: TOGE.x - 30, z: TOGE.z + 20 }, obj: '峠の道で、寝返りを叫ぶ今川の足軽を討つ', max: 100, limit: 90,
      say: [['組頭', '寝返った者がいる。道を開けるな', 3.2]],
      foes: [{ name: '寝返った足軽', from: { x: TOGE.x - 18, z: TOGE.z + 8 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '寝返った足軽を討った' },
    { kind: 'hold', at: { x: TOGE.x - 60, z: TOGE.z + 40 }, label: '崖の道で、先', obj: '崖の道で、先回りする武田の先手を受け止める', r: 16, dur: 45,
      say: [['見張り', '崖の下を武田が回る！', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '先回りの武田の先手', from: { x: TOGE.x - 48, z: TOGE.z + 28 }, list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '先回りの武田の先手', from: { x: TOGE.x - 74, z: TOGE.z + 54 }, list: [uS(2), uA(7)] }] }],
      reward: '崖の道を守った' },
    { kind: 'rest', dur: 8, heal: 0.8, say: [['組頭', '傷を縛れ。息を整えよ', 3]] },
    { kind: 'fight', at: { x: TOGE.x - 80, z: TOGE.z + 60 }, obj: '麓の川端で、追って来る武田の弓を討つ', max: 100, limit: 90,
      say: [['組頭', '川端の弓を黙らせよ', 3.2]],
      foes: [{ name: '追う武田の弓', from: { x: TOGE.x - 68, z: TOGE.z + 48 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '麓の川端を押さえた' },
    // K656 K652⑥ 逸話の段（氏真の重臣・葛山氏元ら二十一人が武田に寝返った（『甲陽軍鑑』B））。本人が斬る。字・札・ボタンは足さない
    { kind: 'rest', dur: 8, heal: 0.8, say: [['組頭', '傷を縛れ。息を整えよ', 3]] },
    { kind: 'fight', at: TOGE, obj: '寝返って武田に付いた今川の重臣の手を斬り伏せる', title: '薩埵峠', sub: '重臣の寝返り', max: 100, limit: 100,
      say: [['葛山氏元', '今川の世は終わりじゃ。武田に付く！', 3], ['組頭', '裏切り者を斬れ。若殿を逃がせ！', 3]],
      foes: [{ name: '寝返った家臣', from: { x: TOGE.x + 12, z: TOGE.z + -14 }, list: [busho('葛山氏元', { mustLive: false, invuln: false, horse: false }), uS(2), uA(8)] }],
      reward: '寝返った重臣の手を斬り伏せた' },
  ],
  win: { banner: '薩埵峠', sub: '殿として退いた', award: '薩埵峠で武田を止め、崩れた軍の殿として退いた', say: [['庵原忠胤', '生きて退いた。若殿は掛川へ向かわれた。我らも追う', 3.4], /* 12/25 K494：早川殿の徒歩の落ち */ ['庵原忠胤', '奥方様は輿も無く、歩いて落ちられたそうな', 3.4]] },
  land: {
    height, muddy: 0.2, groundHalf: Math.round(400 * W), moveLim: Math.round(360 * W),
    paths: [[[-260, 120], [-170, 90], [0, 20], [70, -40]].map(([x, z]) => [x * W, z * W])],
    treeDensity: () => 1.1, clear: (x, z) => [SPAWN, TOGE, HON, ATO].some((p) => Math.hypot(x - p.x * W, z - p.z * W) < 24), trees: 500, tufts: 1600,
  },
}));
const update0 = i14_satta.update;
i14_satta.update = function (rt, dt, ...a) { st4Gate(rt); st4Again(rt); return update0.call(this, rt, dt, ...a); };
i14_satta.onPlayerHit = (rt, v) => { const C = rt.flags.dp?.cur; if (C && v.team !== rt.player.u.team && !v.isStruct && !v.civ) C.jibunHit = true; };
export default i14_satta;
import { waboku } from './k1225_waboku.js';
// K1325（12/25）：勝ちの札を締めの見出しに合わせる（k1225_waboku.js・?k1225nw=0 で前）
waboku(i14_satta, { card: ['薩埵峠', '殿として退いた'] });
