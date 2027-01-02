// ======================================================================
// 信貴山城の戦い　始まりの段「城の麓・夜攻めの支度」（0〜2分半。b_shigisan.js の brief から入れる）
// 史実：片岡城を落とした織田勢（信忠を大将に、光秀・秀吉・筒井順慶ら）は信貴山城を囲み、十月十日に夜攻めにかかった（信長公記巻十）。
// 遊び：①城から火矢が降り、麓の尾根道の脇の枯れ草が燃える ②松永の物見の小組が尾根道を下りて探りに来るので、筒井の先手と払う
//   ③信忠の使番が夜攻めの下知を伝え、法螺で登り始める（climb）。払うか約二分で次へ。字は出さない：火・赤い印・法螺で分からせる。
// ======================================================================
import { enemyGroup, enemyGroupK } from '../bhelp.js';
import { sfx } from '../audio.js';
import { siegeFighter } from '../siege_zones.js';
import { localClear } from '../army_local_way.js';
// kaito_play_1211 の7（「〜を待つ」任務はやめる）：麓の札を行いの字に。?k1211s=0 で前
const K1211S = typeof location === 'undefined' || !/[?&]k1211s=0(&|$)/.test(location.search);
const K1228FM = typeof location === 'undefined' || !/[?&]k1228fm=0(&|$)/.test(location.search);   // 12/28：集合の旗役の引き継ぎを旗の近くの先手へ

// 12/29 K1756-90（中学生の遊び手 三本とも物見の段が 90〜143秒・本人の討ち 0。描かずの記録：物見は (1,-94)＝閉じた木戸の内に現れ、木戸 (0,-66) の裏で止まったまま）：
//   城の守り手は曲輪の内に限る共通の決まり（bhelp.js K1228 ②）が、城の外を下りて来る物見まで木戸の内へ移していた。城から出た組の印（sortie）を付け、
//   戦の支度の間に木戸の外の尾根道へ初めから立たせておき、この段で歩き出させる（装い・下りる道は同じ。本人の前で湧かない）。?k1756sg=0 で前
export const K1756SG = typeof location === 'undefined' || !/[?&]k1756sg=0(&|$)/.test(location.search);
const monomi = [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 4 }, { type: 'bow', n: 1 }];
export function* prebuildK(rt, { dress, MATSU, ROAD, OPEN_I }) {
  if (!K1756SG || rt.G.lord) return;
  const a = ROAD[OPEN_I + 1];
  const g = rt.flags.fumotoPre = yield* enemyGroupK(rt, { fixed: true, sortie: true, capKeep: 6, capKeepWait: true, faction: 'matsunaga', name: '松永の物見の組', anchor: { x: a[0], z: a[1] }, facing: 0, width: 5, order: 'hold', aggro: 0, seekRange: 0, morale: 80, noRout: true, fleeDir: { x: 0, z: -1 } },
    dress(monomi, MATSU));
  // 六人のうち兵の上限で零〜二人に削られていた（文句「物見の姿が少なく、二分以上敵を待つ」）ので、任務の隊として書いた人数を残す（capKeep）。
  // 歩き出すまでは味方の矢玉の的にしない。歩き出した後は尾根の松永勢（F.amb）と同じく、本人でない者の手には三倍固い（本人の刃は同じ）
  g.noEngage = true; g.defMultNpc = 3; g.missileCover = 3;
  for (const u of g.units) u.noTarget = true;
  // 開戦の一コマ目に、三十五m 内で構える組（hold）から櫓の中の守りを二人ずつ引き抜く共通の決まり（naka.js）があり、物見は六人とも櫓へ移されて空になった。
  //   歩き出しを待つ組（path・速さ 0）にして引き抜かれないようにする
  g.order = 'path'; g.path = [[a[0], a[1]]]; g.pathIdx = 0; g.speed = 0;
}

export function install(rt, ctx) {
  const F = rt.flags;
  const { dress, MATSU, ROAD, OPEN_I, march, next } = ctx;
  const t0 = rt.t, W = rt.world;
  let S = null, done = false, tick = 0;
  // 隊の自動判断で迎撃の下知を突撃へ替えると、閉じた門や切岸へ追って止まる。
  // 兵ごとの移動と応戦は続け、登りの合図まで隊の下知だけを保つ。
  const aiBefore = F.oda.map((g) => g.noAI);
  for (const g of F.oda) { g.noAI = true; g.order = 'hold'; g.speed = 3.4; }
  rt.setPhase('fumoto');
  const P0 = { x: rt.player.u.pos.x, z: rt.player.u.pos.z };
  rt.obj('main', K1756SG && F.fumotoPre ? '筒井の先手に続き、尾根道の口まで登れ' : K1211S ? '尾根道の口で筒井の先手と槍を構え、城の火矢を見よ' : '尾根道の口で筒井の先手と構え、夜攻めの下知を待て', 'main');
  // ① 火矢
  rt.after(8, () => {
    if (done || F.ending || rt.over || !rt.player.u.alive) return;
    sfx('arrow', 0.8);
    F.fumotoFire = W.addFire?.(P0.x + 9, P0.z + 6, { size: 1.0, h: 0.4 });
    rt.say('足軽', '城から火矢が来るぞ！', 3.5);
  });
  // ② 松永の物見の小組（尾根道の上から）
  // 開戦五秒でこの段へ入り、十三秒には物見が動き始める。
  // 12/29 K1756-90：本人の出だし (80,-4) は先手の列 (24,-45) から七十m（全戦の「進軍から始める」march_open.js）。物見が先に下りると、本人が着く前に先手が払い終えて本人の相手が残らない（描かずの記録 三本とも討ち 0・物見は 20秒で 0人）。
  //   本人が先手の列の脇へ並んでから下りて来る。それまで矢印は先手を指す（字は任務の一行のまま）。並ばずにいても四十秒で下りて来る
  const beside = () => { const p = rt.player.u.pos, T = gatherUnit()?.pos || P0; return Math.hypot(p.x - T.x, p.z - T.z) < 26; };
  const comeDown = () => {
    if (K1756SG && F.fumotoPre && !done && !rt.over && !F.ending && rt.t - t0 < 40 && !beside()) { rt.after(0.5, comeDown); return; }
    rt.unmark('fumoto0');
    if (done || F.ending || rt.over || !rt.player.u.alive) return;
    // 二つ先は閉じた木戸。物見はその手前の尾根道から下り、門をまたがない。
    const a = ROAD[Math.min(ROAD.length - 1, OPEN_I + 1)] || [P0.x, P0.z - 30];
    const entry = { x: a[0], z: a[1] };
    const pre = F.fumotoPre; F.fumotoPre = null;
    if (pre) for (const u of pre.units) u.noTarget = false;
    if (pre?.units.some(siegeFighter)) { S = pre; S.noEngage = false; S.speed = null; S.aggro = 26; S.seekRange = 34; }
    else S = enemyGroup(rt, { sortie: K1756SG, faction: 'matsunaga', name: '松永の物見の組', anchor: entry, facing: Math.PI, width: 5, order: 'hold', aggro: 26, seekRange: 34, morale: 80, fleeDir: { x: 0, z: -1 },
      // 画面外へ置き直す時も、切岸や閉じた木戸の向こうへ出さない。
      // 12/11 二巡目 kaito_play_1211 の10・11（任務の相手に届かない）：見える所を避けて置き直された物見が、木戸の前の谷（高さ105）でなく西の高み (-27,-54・高さ116) に立ち、
      //   そこから下りられず百秒立ったまま、本人は谷から登れず印だけが切岸の上を指した（naive の通し 15〜115秒）。置き直しは木戸の前と同じ高さ（差三m 内）の所だけ。?k1211s=0 で前
      spawnPointOK: (x, z) => (!K1211S || Math.abs(W.heightAt(x, z) - W.heightAt(entry.x, entry.z)) < 3) && localClear(rt.army, { x, z }, entry, true) },
      dress(monomi, MATSU));
    // 物見も尾根の折り返しを下る。麓へ直進すると切岸で止まって接敵しない。
    S.fixed = false;
    march(rt, S, ROAD.slice(OPEN_I, Math.min(ROAD.length, OPEN_I + 2)).reverse());
    S.onArrive = (q) => { q.order = 'attack'; q.aggro = 30; };
    rt.army.play?.('eshout', { x: a[0], z: a[1] }, 1.2);
    rt.say('組頭', '尾根道を下りて来る者がおる！　松永の物見じゃ、払え！', 4);
    rt.obj('main', '尾根道を下りて来た松永の物見を、筒井の先手と払え', 'main');
    rt.marker('fumotoS', () => (S.units.some(siegeFighter) ? S.center() : null), '松永の物見', { red: true, group: S });
  };
  rt.after(8, comeDown);
  // 払った後：信忠の使番の下知 → 筒井の先手の旗へ寄ると法螺で登り始める
  let gather = 0;
  // 旗役が倒れたら、生きている先手へ集合先を引き継ぐ。倒れた位置へ呼び戻さない。
  // 12/28 クラウド 信貴山の持ち主（act bot 携帯 描かず 0836・main の 0841 の二本が麓の段に「筒井の先手の旗へ寄れ」のまま千三百八十秒止まり〔失〕。
  //   描かずの見張り：旗役（F.tsuU）は物見との斬り合いで三十秒ほどで討たれ、本人は筒井の先手の生き残り (27,-45) の四m (31,-47) に立っていたのに段が進まない＝
  //   引き継ぎ先が F.oda の並びで一番初めの生きた兵（筒井の先手でない遠くの組）になり、印も集合の八m もそこを指していた）。
  //   旗役が生きていれば旗役のまま。倒れた時は、旗役が最後に居た所（始めの旗の所）に一番近い生きた先手へ引き継ぐ（?k1228fm=0 で前）
  // 旗役は物見との斬り合いで三十秒ほどで討たれる事がある（集合の下知より前）。始めの旗の所を覚えておく（本人の出だしの所でなく）
  const lastT = { x: F.tsuU?.pos?.x ?? P0.x, z: F.tsuU?.pos?.z ?? P0.z, set: !!F.tsuU };
  const gatherUnit = () => {
    if (K1228FM) {
      const t = F.tsuU;
      if (t?.team === 0 && siegeFighter(t)) { lastT.x = t.pos.x; lastT.z = t.pos.z; lastT.set = true; return t; }
      let best = null, bd = Infinity;
      for (const g of F.oda) for (const u of g.units) {
        if (u.team !== 0 || !siegeFighter(u)) continue;
        const d = Math.hypot(u.pos.x - lastT.x, u.pos.z - lastT.z);
        if (d < bd) { bd = d; best = u; }
      }
      return best;
    }
    if (F.tsuU?.team === 0 && siegeFighter(F.tsuU)) return F.tsuU;
    for (const g of F.oda) for (const u of g.units) {
      if (u.team === 0 && siegeFighter(u)) return u;
    }
    return null;
  };
  // 12/11 二巡目 kaito_play_1211 の10・11（印が切岸の向こう）：物見を追って木戸の前 (0,-54) まで上がった本人から、旗 (34,-45) へは切岸で真っすぐ下りられず、
  //   印へ歩く通しが百二十秒その場で止まった。真っすぐ行けない間は、尾根道の上で旗に一番近い「ここから歩いて行ける点」を印が指す。?k1211s=0 で前
  let way = null, roadPts = null;
  const wayTick = () => {
    way = null;
    if (!K1211S) return;
    const p = rt.player.u.pos, T = gatherUnit()?.pos || P0;
    if (Math.hypot(p.x - T.x, p.z - T.z) < 8 || localClear(rt.army, p, { x: T.x, y: T.y ?? W.heightAt(T.x, T.z), z: T.z }, true)) return;
    if (!roadPts) {
      roadPts = [];
      for (let i = 1; i < ROAD.length; i++) {
        const a = ROAD[i - 1], b = ROAD[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4));
        for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; roadPts.push({ x, y: W.heightAt(x, z), z }); }
      }
    }
    // 12/29 K1756-90：真っすぐの近さで点を選ぶと、折り返しの道の角 (19,-19) と (24,-43) の間で印が行き来し、本人は三百九十秒その下を回った（描かずの記録）。
    //   道の順で選ぶ：旗に一番近い道の所へ向けて、本人からいま真っすぐ歩ける一番先の点を指す
    if (K1756SG) {
      let ti = 0, td = Infinity, pi = -1, pd = Infinity;
      for (let i = 0; i < roadPts.length; i++) {
        const q = roadPts[i], a = Math.hypot(q.x - T.x, q.z - T.z), b = Math.hypot(q.x - p.x, q.z - p.z);
        if (a < td) { td = a; ti = i; }
        if (b < pd && b < 45 && (b < 2.5 || localClear(rt.army, p, q, true))) { pd = b; pi = i; }
      }
      if (pi >= 0) {
        const st = ti >= pi ? 1 : -1; let k = pi;
        for (let i = pi, n = 0; n <= 16 && i !== ti + st; i += st, n++) if (localClear(rt.army, p, roadPts[i], true)) k = i;
        if (Math.hypot(roadPts[k].x - p.x, roadPts[k].z - p.z) <= 2.5 && k !== ti) k = Math.max(0, Math.min(roadPts.length - 1, k + st));
        way = roadPts[k]; return;
      }
    }
    let bd = Math.hypot(p.x - T.x, p.z - T.z) - 2;
    for (const q of roadPts) {
      const d = Math.hypot(q.x - T.x, q.z - T.z);
      if (d < bd && Math.hypot(q.x - p.x, q.z - p.z) > 2.5 && localClear(rt.army, p, q, true)) { bd = d; way = q; }
    }
  };
  const finish = () => {
    gather = rt.t;
    rt.unmark('fumotoS');
    rt.say('信忠の使番', '信忠様の御下知じゃ！　諸口から一斉に夜攻めをかけよ！', 4);
    rt.obj('main', K1211S ? '筒井の先手の旗へ寄れ。そろえば登る' : '筒井の先手の旗へ寄り、登る合図を待て', 'main');
    rt.objProgress('main', '');
    rt.marker('fumotoT', () => (K1211S && way) || gatherUnit()?.pos || P0, '筒井の先手の旗', { h: 3, guideAlways: true, guidePriority: 400 });
  };
  const go = () => {
    done = true; F.fumotoDone = true;
    rt.unmark('fumotoT');
    rt.say('筒井の侍', '来たか。松明を消せ、声を立てるな。尾根を登るぞ', 3.5);
    rt.after(3.5, () => {
      if (F.ending || rt.over || !rt.player.u.alive) return;
      F.oda.forEach((g, i) => { g.noAI = aiBefore[i]; });
      next();
    });
  };
  if (K1756SG && F.fumotoPre) rt.marker('fumoto0', () => gatherUnit()?.pos || P0, '筒井の先手', { h: 3, guidePriority: 1 });
  return {
    update(dt) {
      if (done || F.ending || rt.over || !rt.player.u.alive) return;
      if ((tick -= dt) > 0) return;
      tick = 0.5;
      const el = rt.t - t0;
      if (gather) {
        const p = rt.player.u.pos, T = gatherUnit()?.pos || P0;
        wayTick();
        // 集合前に時計だけで登りへ移ると、任務の場に就かなかったと誤って負ける。
        // 12/28：印の先手が組の中で立つと、遊び手は十m ほどの所で「着いた」と止まり、八m に入らず千秒余り段が進まなかった（描かずの見張り：本人 (31,-48)・印 (22,-43)）。
        //   先手の組の脇（十二m 内）に着けば集まったと見る（?k1228fm=0 で前の八m）
        if (Math.hypot(p.x - T.x, p.z - T.z) < (K1228FM ? 12 : 8)) go();
        return;
      }
      if (!S) { if (el > 110) finish(); return; }
      let n = 0;
      for (const u of S.units) if (siegeFighter(u)) n++;
      rt.objProgress('main', n ? `松永の物見 ${n}人` : '');
      // 11/17 K358（写真の目）：物見を四十秒ほどで払い終えても八十秒まで次の下知が無く、行き先の印の前で「何も起きない」が続いた。払って三秒で使番の下知へ。
      if (!n) S.clearT = S.clearT ?? rt.t;
      if ((!n && (el > 80 || rt.t - S.clearT > 3)) || el > 150) {
        if (!n) rt.award((t) => t.side.push('夜攻めの前に、松永の物見を払った'), '松永の物見を払った');
        else for (const u of S.units) if (u.alive) { u.fleeing = true; u.moraleFleeDir = { x: 0, z: -1 }; }
        finish();
      }
    },
  };
}
