// ======================================================================
// 小田原征伐　「城を出る兵」の段（14〜15分）　docs/toyo15_plan_1108.md の 15
// 史実：七月五日、氏直は城を出て滝川雄利の陣へ降った。城の兵は武器を置いて城を出、城は豊臣方に渡された。
// 遊び：官兵衛を本丸の門へ送り届けた後、門が開き、北条の兵が槍を伏せて列を作って出てくる。北条の旗が下がる。
//   戦では終わらない。主人公は門の前で見届ける（印の所に立って待つ）。済むと戦の win（開城・天下統一の終幕）。
// 入れ方：b_t12_odawara.js の depthStart の段の並びの最後（官兵衛の段の後）に step(H) を置く。
// ======================================================================
import { enemyGroup, nm } from '../bhelp.js';
import { sfx } from '../audio.js';
import { ON as MITO, begin as mitoBegin, column as mitoColumn } from './mitodoke.js';
const KJFIX = !(typeof location !== 'undefined' && /[?&]k1219kj=0(&|$)/.test(location.search));

// 終幕に入った後も、後列が門を出て槍を置くまで見守る。
function settle(rt, C, H) {
  for (const g of C.groups) {
    if (g.seated) continue;
    let outside = 0, living = 0;
    for (const u of g.units) if (u.alive && !u.gone) {
      living++;
      // 持ち場への完全な整列を待たず、実際に門を出た兵から槍を置く。
      // 門内の後列は歩き続け、時間だけで到着扱いにしない。
      if (u.pos.z < H.KGATE.z + 6) continue;
      outside++;
      if (!u._kaijoSeen) { u._kaijoSeen = true; C.surrenderedCount = (C.surrenderedCount || 0) + 1; }
      if (u.wpnKind !== 'none') {
        rt.army.dropWeapon(u);
        u.wpn = null; u.wpnKind = 'none';
      }
    }
    // 各列の六割が実際に門外で槍を置けば、開城を見届けたことになる。
    // 残りの兵は歩き続ける。一人の整列待ちを戦全体の条件にしない。
    if (living > 0 && outside >= Math.ceil(living * 0.6)) g.surrendered = true;
    if (living > 0 && outside === living && !(g._kjAt != null && g.order === 'path' && rt.t < (g._kjT ??= rt.t + 20))) {
      g.order = 'hold'; g.seated = true;
      for (const u of g.units) if (u.alive && !u.gone) u._crouch = true;
    }
  }
}

// 12/31 K1756-113（kaito「急に飛ぶのをやめて」）：列を段の中で組むと、本人が門前（二十三m）に居るので、共通の「目の前に湧かせない」（bhelp.js enemyGroupK の K1228①）が
//   東の端 (151,-123)・西の丘 (-54,-173) に組んで歩かせ、四十五秒で映ったまま門へ飛ばしていた（三本とも三列全部）。三十人のはずが兵の上限で六人だった。
//   城の兵は初めから城の中に居る：官兵衛が城へ歩き出す時（本人は門から百m 余り・扉は閉まっている）に本丸の内へ三列を並べ、門が開いたら順に歩いて出す。?k1756oj=0 で前
const OJ = !/[?&]k1756oj=0(&|$)/.test(globalThis.location?.search || '');
const WAIT = [[0, -13], [5, -14], [10, -15]];   // 門の内の待ち場（KGATE から。塀と閉じた扉の陰）
export function prep(rt, H) {
  if (!OJ || rt.flags.kjPre) return;
  const pre = rt.flags.kjPre = [];
  for (let k = 0; k < 3; k++) {
    const x = H.KGATE.x + WAIT[k][0], z = H.KGATE.z + WAIT[k][1];
    const g = enemyGroup(rt, { faction: 'hojo', name: '城を出る北条の兵', anchor: { x, z }, fixed: true, facing: 0, width: 3, formation: 'column', aggro: 0, morale: 100, noRout: true, noAI: true, order: 'hold',
      popOk: true, noGuard: true, noSleepFar: true, capKeep: 10, capKeepWait: true, roadColumn: true, followColumnRoad: true, speed: 1.4, arriveNoncombat: true },
    H.dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 8 }], H.HOJO));
    g.peaceful = true; g.fire = false; g.kaijoColumn = true;
    for (const u of g.units) { u.noTarget = true; u.invuln = true; }
    pre.push(g);
  }
}

export function step(H) {
  return {
    kind: 'move', key: 'kaijo', noCheck: OJ,   // 門脇の丸に着いただけで〔済〕の印が出て、見届ける六十秒 右上の任務が消えていた（段の終わりに出す）
    start(rt, C) {
      const F = rt.flags;
      C.at = H.WATCH; C.goal = H.WATCH; C.groups = []; C.say = 0;
      F.settleKaijo = () => settle(rt, C, H);
      F.day = 3; F.keisen = 0;
      rt.banner('七月五日', '北条氏直が降り、小田原城が開く');
      rt.obj('dp', '本丸の門の前で、城を出る北条の兵を見届けよ', 'main');
      // 印から遠く塀を挟む時（官兵衛の段の終わりに東の総構えの内に残った時）は、官兵衛の通った辻を順に示す
      rt.marker('dp', () => C.goal, '本丸の門の前', { h: 3 });
      // 北条の旗が下がり始める（t12_odawara/tenka.js の tick が下げる）
      F.lowerT = rt.t - 1.5; F.lowering = true;
      mitoBegin(rt);   // ?k1756oda=0 で前：扉・列の幟・煙
      // 11/28 19:20 UTC クラウド小田原の持ち主：act bot 1500秒の時切れ（開城の段 1035秒〜）。印から四十歩東 (91,-100) で
      //   残った北条の隊と斬り合い続け、門脇の印へ来なかった。氏直が降った後は城中の兵も刃を収める（史実：城兵は武器を置いて出た）。
      for (const g of rt.army.groups || []) {
        if (g.team !== 1 || g.kaijoColumn) continue;
        g.peaceful = true; g.fire = false; g.aggro = 0;
        if (g.order !== 'path') g.order = 'hold';
        for (const u of g.units) if (u.alive) u.noTarget = true;
      }
      sfx('taiko', 0.5);
      // 12/05 19:30 UTC クラウド小田原の持ち主（K582 戦の長さ）：act bot 2戦に1戦、開城の段が169秒（もう1戦は72秒）＝本人は印で待ち、
      //   城を出る列が門の内で詰まり槍を置いた兵が六人に届かなかった。官兵衛（門前 (42,-109) へ着く）と北条の出迎えの侍が、列の通る門の筋 x=41 の上に立っていた。
      //   開城の段の初めに、二組を門の外の東の脇（列の筋から四歩、本人の印との間）へ寄せる
      for (const g of [F.envoy, F.demukae]) if (g) {
        g.anchor = { x: H.KGATE.x + 4.5, z: H.KGATE.z + 5 }; g.dest = null; g.path = null; g.order = 'hold';
        for (const u of g.units) if (u.alive && !u.gone && Math.abs(u.pos.x - H.KGATE.x) < 3 && u.pos.z > H.KGATE.z - 15 && u.pos.z < H.KGATE.z + 18) {
          const x = H.KGATE.x + 4 + Math.random() * 1.5, z = H.KGATE.z + 4 + Math.random() * 2.5;
          if (rt.world?.walkable?.(x, z) === false) continue;
          u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt(x, z); u.warpedOnce = true; if (u.mesh) u.mesh.position.copy(u.pos);
        }
      }
      // 12/05 08:25 UTC クラウド小田原の持ち主（K582 戦の長さ）：act bot 1500秒の時切れ＝使いの段の終わりに本人が総構えの東の内 (91,-105) に残り、
      //   印の辻 (100,-62) へ四百秒寄れなかった。開城は使いの段から日が飛ぶ（七月五日）ので、遠い時は K667 の押した時だけ移るボタンで門脇の印へ
      { const p0 = rt.player.u.pos; if (H.warp && Math.hypot(p0.x - H.WATCH.x, p0.z - H.WATCH.z) > 20) H.warp(rt, H.WATCH.x + 2, H.WATCH.z + 2, Math.PI, '本丸の門の前へ移る'); }
    },
    tick(rt, C, m, ctx, el) {
      const F = rt.flags;
      const line = (t, f) => { if (el >= t && C.say < t) { C.say = t; f(); } };
      line(1, () => rt.say('北条の侍', '殿の御下知じゃ。槍を置け。城を出る', 3.4));
      // 城を出る兵の列（槍を伏せ、門の外で座る）
      for (const [t, k] of [[4, 0], [16, 1], [28, 2]]) if (el >= t && !C['out' + k]) {
        // 前の列が門内にいる間は同じ場所に次の列を重ねない。
        // 門で詰まった場合も待ち続けず、三十秒後には次の列を出す。
        const prev = k > 0 ? C.groups[k - 1] : null;
        if (k > 0 && (!prev || (el < t + 30 && !prev.units.some((u) => u.alive && !u.gone && u.pos.z > H.KGATE.z + 6)))) continue;
        C['out' + k] = true;
        // 前の列が門内で詰まった時は、後の列を同じ場所に重ねず門の出口から歩かせる。
        const startZ = prev && !prev.units.some((u) => u.alive && !u.gone && u.pos.z > H.KGATE.z + 6) ? H.KGATE.z + 3 : H.KGATE.z - 13;
        // 本丸の門は KGATE より北。出現位置を固定し、見えない場所への自動移動で塀の向こうに置かれないようにする。
        const w = rt.flags.kjPre?.[k];
        if (w && w.units.some((u) => u.alive && !u.gone)) {   // 本丸の内で待っていた列が、門を抜けて歩いて出る
          // 門を出たら左手へ折れ、三列が重ならずに並んで座る（本人の画の中・門の口は空ける）
          w.path = [[H.KGATE.x, H.KGATE.z - 12], [H.KGATE.x, H.KGATE.z + 9 + k * 4], [H.KGATE.x - 16, H.KGATE.z + 9 + k * 4]]; w._kjAt = el;
          w.pathIdx = 0; w.dest = null; w.order = 'path'; w._kjZ = H.KGATE.z - 13;
          mitoColumn(rt, w); C.groups.push(w); continue;
        }
        const g = enemyGroup(rt, { faction: 'hojo', name: '城を出る北条の兵', anchor: { x: H.KGATE.x, z: startZ }, fixed: true, facing: 0, width: 3, formation: 'column', aggro: 0, morale: 100, noRout: true, noAI: true,
          // 12/19 04:30 UTC 小田原の持ち主（1260秒の時切れの元）：新しく組まれた備を後詰の群れの所から歩かせる共通の部品（spawn_hide.js の端の群れ・12/14）が、
          //   この列も西の端 (-188,-152) へ移し order move で門へ歩かせていた（描かずの照らしで spawn_hide.js walk の下知の替えを捕えた）。
          //   列は門の内から出て来るのが筋なので popOk（spawn_hide の外し）と noGuard でその場に出す
          popOk: true, noGuard: true,
          // 列の後ろも櫓門を抜けてから左右へ分かれる。門内から斜めに向かうと後列が板塀に当たる。
          order: 'path', roadColumn: true, followColumnRoad: true, pathIdx: 0,
          // 十人の後列の長さも門外へ収まるよう、曲がる所と終点を南へ伸ばす。
          path: [[H.KGATE.x, startZ], [H.KGATE.x, H.KGATE.z + 16], [H.WATCH.x - 8 + k * 5, H.WATCH.z + 18]],
          speed: 1.4, arriveNoncombat: true },
        H.dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 8 }], H.HOJO));
        g.peaceful = true; g.fire = false; g.kaijoColumn = true;
        for (const u of g.units) { u.noTarget = true; u.invuln = true; }
        g._kjZ = startZ;
        mitoColumn(rt, g);
        C.groups.push(g);
      }
      // 12/19 03:45 UTC クラウド小田原の持ち主（K582・act bot 描かず --mobile 2本とも 1260秒の時切れ）：列の兵が門でなく西の端 (-188,-152) に現れ、
      //   下知が path から move・attack に替わって (-50,-138) で止まり、門を出る兵が0のままだった（元は spawn_hide.js の端の群れ＝上の popOk で外した。これは残る崩れの備え）。
      //   一秒ごとに、門から四十m より遠い列の兵は門の内の出所へ戻し、下知を path に戻す。?k1219kj=0 で前
      if (KJFIX && rt.t >= (C.fixT ?? 0)) {
        C.fixT = rt.t + 1;
        for (const g of C.groups) {
          if (g.seated) continue;
          // 12/29 K1756-113：列が共通の部品で場の端（東 (151,-123)・西の端）へ移された後、下は兵だけを門へ戻し、組の目当て（anchor）は端のままだった。
          //   兵は端の目当てへ歩こうとして門を出ず、城の中と西の丘を迷った（80 秒で槍を置いた兵 0・門の絵が変わらない根）。目当ても門の出所へ戻し、道の始めから歩かせる
          if (MITO && g.anchor && Math.hypot(g.anchor.x - H.KGATE.x, g.anchor.z - H.KGATE.z) > 40) { g.anchor.x = H.KGATE.x; g.anchor.z = g._kjZ ?? H.KGATE.z - 13; g.facing = 0; g.pathIdx = 0; g.dest = null; }
          let moved = 0;
          for (const u of g.units) if (u.alive && !u.gone && Math.hypot(u.pos.x - H.KGATE.x, u.pos.z - H.KGATE.z) > 40) {
            const x = H.KGATE.x + (moved % 3 - 1) * 0.9, z = (g._kjZ ?? H.KGATE.z - 13) - Math.floor(moved / 3) * 1.2; moved++;
            u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt(x, z); u.warpedOnce = true; u.noTarget = true; u.target = null; if (u.mesh) u.mesh.position.copy(u.pos);
          }
          if (moved || g.order !== 'path') { g.order = 'path'; g.dest = null; g.pathIdx = moved ? 0 : g.pathIdx || 0; g.peaceful = true; g.aggro = 0; g.fire = false; }
        }
      }
      settle(rt, C, H);
      line(8, () => rt.say('黒田官兵衛', '城の者には手を出すな。殿下は命を助けると仰せじゃ', 3.6));
      line(14, () => rt.say(nm(rt), '総構えの堀の前では退いたが……今度は刃を交えずに城が開く', 3.6));
      line(21, () => rt.say('北条の兵', '鎧も槍もまだある。……それでも、置くのか', 3));
      line(26, () => rt.say('井伊直政', 'もはや刀を抜くには及ばぬ。囲みを保った皆の働きよ', 3.6));
      line(32, () => rt.say('黒田官兵衛', '氏直殿は滝川殿の陣へ参られる。……北条の百年が、今日で終わる', 4));
      // 12/31：台詞は三十二秒で尽き、三つ目の列が出るまで三十秒 何も起きなかった（中学生 bot 四本とも 973〜1144 秒）。二の列・三の列が門を抜けた時に一言ずつ
      if (OJ) for (const [k, who, tx] of [[1, '北条の侍', '城の内には米も矢玉も、まだ積んである。……それでも、殿は民を生かす道を選ばれた'], [2, '井伊の侍', '誰も槍を向けぬ。……これが、戦の終わりか']])
        if (el > 36 && !C['kjS' + k] && el - (C.kjSt ?? -9) > 6 && C.groups[k]?.units.some((u) => u.alive && u.pos.z > H.KGATE.z + 6)) { C['kjS' + k] = 1; C.kjSt = el; rt.say(who, tx, 4.4); break; }
      const P = rt.player.u.pos;
      // 印と進路を同じ辻に揃え、塀越しに門へ直進して止まらないようにする。
      if (rt.t >= (C.wayT ?? 0)) {
        C.wayT = rt.t + 0.5;
        C.goal = H.wayTo && Math.hypot(P.x - H.WATCH.x, P.z - H.WATCH.z) > 12 ? H.wayTo(rt, P, H.WATCH) : H.WATCH;
      }
      // 門の中央で待つと本人が退場の列を塞ぐ。門脇の印へ寄せて道を空ける。
      // 11/19 05:50 UTC クラウド小田原の持ち主：act bot 1500秒の時切れ（開城の段 923秒〜・千十六秒から六十秒なにも起きない）。
      //   本人が印の六〜十m（着いた扱いの内）で待つか、列の一つが門の内で詰まって「槍を置いた」にならないと、段が終わらなかった。
      //   着いた扱いを十mに揃える。列が詰まった時も、実際に槍を置いた兵を見届ける。
      C.near = Math.hypot(P.x - H.WATCH.x, P.z - H.WATCH.z) < 10;
      rt.objProgress('dp', C.near ? '槍を置いて城を出る北条の兵を見届ける' : '本丸の門脇の印へ進み、北条の兵の通り道を空ける');
      // 三番目の列も主な兵が門外で槍を置き、本人が門前にいる時だけ済ませる。
      // 兵の上限で列が小さくなった時も、実際に出られる兵の数に合わせて見届ける。
      // 到着していない列はそのまま歩き続け、時間だけで槍を置いた扱いにはしない。
      let available = 0;
      for (const g of C.groups) for (const u of g.units) if (u.alive && !u.gone) available++;
      const required = Math.min(6, available);
      return el > 38 && C.near && C.groups.length === 3 &&
        (C.groups.every((g) => g.surrendered || !g.units.some((u) => u.alive && !u.gone)) && C.surrenderedCount > 0 ||
          (el > 70 && C.surrenderedCount > 0 && C.surrenderedCount >= required) ||
          // 門で後列が詰まっても、実際に門を出て武器を置いた兵を見届けていれば先へ進む（12/05 19:30：180→100秒。戦の長さ）
          (el > 100 && C.surrenderedCount > 0));
    },
    end(rt) {
      rt.unmark('dp');
      rt.objDone('dp');
    },
  };
}
