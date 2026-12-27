// 太田城 ③ 6〜9分「水を入れる」：堤が繋がり、出水の堰を開く。紀の川の水が回り、城の周りが水に沈んでいく。
// 日が暮れ、雑賀衆が小舟で水の上から堰を壊しに来る。堰を守る。
import { P, SAIKA, setMound, konishiFleet, sortie, sortieAt } from './scene.js';
import { troops, reports, move, broken, near, living } from '../toyo15/kit.js';
import { sfx } from '../audio.js';
import chikutei from './s2_chikutei.js';

// 12/08 クラウド（K823）：15分に満たない分の刻限の延ばし（?ota4=0 で前）
const OTA4_OFF = typeof location !== 'undefined' && /[?&]ota4=0\b/.test(location.search || '');
const OTA1212_OFF = typeof location !== 'undefined' && /[?&]ota1212=0\b/.test(location.search || '');
// 12/12 16:30 UTC クラウド 紀州の一時間の持ち主（13:53 の [未]：act bot 1350 で段3 の本人の討0＝一・二の舟を堰の護衛が先に討ち切る）：
//   一・二の舟の衆も味方の刃では浅手 0.35 だけ（三の舟・段2 の打って出た衆と同じ。数・強さ・本人の刃は同じ）。?k1212b=0 で前
const K1212B = typeof location !== 'undefined' && /[?&]k1212b=0\b/.test(location.search || '');
// 12/19 17 UTC クラウド 紀州の一時間の持ち主（14:46 の [未]：段3 で本人が堰に立ったまま敵0 が六十〜百二十秒）：一・二の舟は輪を抜けると道の上の
//   秀長の衆・味方の新手と斬り合って十五秒で討たれ、本人の前に来なかった。一・二の舟も三の舟と同じく本人を目指して漕ぎ寄せ（狙わせず駆け抜け）、
//   本人の二十四m 内で本人へ打ちかかる（数・強さ・出る所は同じ）。?ota1219s=0 で前
const OTA1220B2_OFF = typeof location !== 'undefined' && /[?&]ota1220b2=0\b/.test(location.search || '');
const OTA1223I_OFF = typeof location !== 'undefined' && /[?&]ota1223i=0\b/.test(location.search || '');
const OTA1223J_OFF = typeof location !== 'undefined' && /[?&]ota1223j=0\b/.test(location.search || '');
const OTA1226B_OFF = typeof location !== 'undefined' && /[?&]ota1226b=0\b/.test(location.search || '');
const OTA1226A_OFF = typeof location !== 'undefined' && /[?&]ota1226a=0\b/.test(location.search || '');
const OTA1226NB_OFF = typeof location !== 'undefined' && /[?&]ota1226nb=0\b/.test(location.search || '');
const OTA1219S_OFF = typeof location !== 'undefined' && /[?&]ota1219s=0\b/.test(location.search || '');
//   出る所も、輪の内の道（城の西の塀と堤の間）は味方の衆が詰まって舟の衆が三十秒余り止まった（act bot 1650 の POSLOG (-41,-4〜-7)）ので、
//   堰の外の紀の川の側（輪の外・堰から五十m 余り・本人から四十m 以上・味方の一番少ない所）から漕ぎ寄せる
const boatAt = (from, rt) => {
  if (OTA1219S_OFF) return sortieAt(from, rt);
  const p = rt.player.u.pos, W = rt.world, aT = Math.atan2(P.weir.x, P.weir.z);
  const allies = (rt.army?.units || []).filter((u) => u.alive && !u.gone && u.team === 0 && !u.isPlayer && !u.isStruct);
  let best = null, bs = Infinity;
  for (const da of [0.3, -0.3, 0.55, -0.55, 0]) for (const r of [100, 112]) {
    const x = Math.sin(aT + da) * r, z = Math.cos(aT + da) * r;
    if (W?.walkable?.(x, z) === false || Math.hypot(x - p.x, z - p.z) < 40) continue;
    let n = 0; for (const u of allies) if (Math.abs(u.pos.x - x) < 25 && Math.abs(u.pos.z - z) < 25) n++;
    if (n < bs) { bs = n; best = { x, z }; }
  }
  return best || sortieAt(from, rt);
};
const toMe = (g, rt) => { const me = rt.player.u; if (OTA1219S_OFF || !me.alive) return false; g._otSk = null; sortie(g, rt, true); return true; };
export default {
  goal: '出水の堰を開き、小舟の雑賀衆から守れ',   // 11/18 クラウド：長い文が 874×402 の右上で三行目に切れ「堰を…」になった
  pin: { ...P.weir, label: '出水の堰' },
  enter(rt, F) {
    // 再開で築堤の三波まで作り直されても、堰へ追い掛け続けさせない。
    chikutei.leave(rt, F);
    // 堰の開放と出撃の予約は一組で作り直す。保存された時刻だけ戻ると、小舟が来ずに終われなくなる。
    F.boats = []; F.weirRun = { opened: null }; F.weirLift = 0; F.weirGuard = 0; F.boatsWithdrawn = false;
    F.s3K0 = rt.stats?.kills || 0;   // 12/12 K780：この段で本人が討った数の基
    F.dug = 1;
    setMound(F, 1);
    move(F.friends, { x: P.weir.x - 6, z: P.weir.z - 6 }, true);
    rt.say('羽柴秀長', '堤は繋がった。堰へ行け。水を入れる', 3.5);
  },
  tick(rt, dt, t) {
    const F = rt.flags, W = rt.world, run = F.weirRun;
    // 12/26 10:05 UTC クラウド 紀州の一時間の持ち主（act bot --mobile 0957 の310秒 ★ まだ同じ：小舟の衆の足軽が訳[aiT0.1・行無・押1] で本人の横に六秒）：
    //   下の半秒ごとの手は小舟の組（F.boats）が有る間だけ・組の名で選ぶので、そこから外れた者が残っていた。段3 の間は組の名・枠にかかわらず、
    //   本人の三・五m 内（高さ三m 内）で狙いも打ちも無い敵の兵は、四分の一秒ごとに本人へ打ちかからせ一・五秒は考え直させない（数・強さは同じ）。?ota1226nb=0 で前
    if (!OTA1226NB_OFF && (F._s3NbT = (F._s3NbT || 0) - dt) <= 0) {
      F._s3NbT = 0.25;
      const me = rt.player.u;
      if (me.alive && !me.noTarget) for (const u of rt.army.units) {
        if (u.team === me.team || !u.alive || u.gone || u.fleeing || u.noTarget || u.isStruct || u.civ || u.target || u.atk || u.reload) continue;
        if (Math.abs(u.pos.x - me.pos.x) > 3.6 || Math.abs(u.pos.z - me.pos.z) > 3.6 || Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) >= 3.6 || Math.abs(u.pos.y - me.pos.y) >= 3) continue;
        if (u.group && u.group.order === 'hold') continue;
        u.target = me; u.atk = null; u.moveTo = null; u.aiT = Math.max(u.aiT || 0, 1.5);
      }
    }
    // 12/05 08:25 UTC クラウド 紀州の持ち主：中学生 bot（--mobile・POSLOG）で段3 の始め 164〜217秒、本人が堤 (-16,-44) に立ち、
    //   ①②で逃げた様子見の衆・鉄砲衆の一人ずつが二十五歩内で逃げ切れずに残り、堰へ向かわず五十秒（「30秒 印も敵も無い」）。
    //   前の段の衆で、逃げか退きのまま六秒ほとんど動かない者は外す（逃げた者を消すだけ・数と強さは同じ）
    if ((F._s3StrayT = (F._s3StrayT || 0) - dt) <= 0) {
      F._s3StrayT = 3;
      for (const g of [F.scout, F.scout2, ...(F.waves || [])]) if (g) for (const u of g.units || []) {
        if (!u.alive || u.gone || !(u.fleeing || g.order === 'retreat')) { u._s3At = null; continue; }
        const w = u._s3At; u._s3At = { x: u.pos.x, z: u.pos.z, n: w && Math.hypot(w.x - u.pos.x, w.z - u.pos.z) < 1.5 ? w.n + 1 : 0 };
        if (u._s3At.n >= 2) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } }
      }
    }
    if (run.opened === null && near(rt, P.weir, 9)) {
      run.opened = t; F.waterTo = 0.25; F.weirLift = 0;
      F.weirSolid.yBot = W.heightAt(P.weir.x, P.weir.z) + 3;
      sfx('wood', 0.8);
      rt.say('人夫頭', '堰板を上げるぞ！　水が回る！', 3);
      if (W.setTime) { W.dayClock = null; W.setTime('dusk'); if (W.fade) W.fade.dur = 40; }
      reports(rt, [
        [20, '使番', '城の周りの田が水に沈んでいきます！'],
        // 11/28 21:10 クラウド 紀州：関所の bot が堰に着いてから小舟が来るまで二十秒立ち尽くした（259秒・段3）。一つ目の小舟を二十五秒→八秒に早める
        [8, '足軽', '水の上に小舟じゃ！　雑賀の衆が堰を壊しに来る！', () => {
          if (F.step !== 3 || F.weirRun !== run || F.boatsWithdrawn) return;
          // 再開時は戦える隊だけを使う。前の回に崩れた隊を選ぶと、小舟が来ない。
          const g = rt.army.groups.find((g) => g.team === 1 && g.name === '小舟で寄せる雑賀衆' && !g.routed && g.order !== 'retreat' && !broken(g, 0.35)) || troops(rt, false, '小舟で寄せる雑賀衆', boatAt({ x: -30, z: -26 }, rt), [{ type: 'ashigaru', n: 9 }, { type: 'gun', n: 2 }], SAIKA, { free: true, aggro: 18 });
          F.boats.push(g);
          if (!toMe(g, rt)) { g._otSk = null; move(g, P.weir, true); if (!g._otSeen) { g._otSeen = true; sortie(g, rt); } }
          if (!K1212B) for (const u of g.units || []) u.takeNonPlayer = 0.35;
        }],
        // 11/19 k365-cloud-41：史実で小西行長が安宅船を水の上へ入れ、城へ大筒を撃ち込んだ（紀州攻めの水攻め）
        [42, '足軽', '小西様の大船が水の上へ出た！　城の屋根へ大筒を撃ち込んでおる', () => { sfx('far', 0.7); konishiFleet(rt); }],
        [58, '使番', '城の中の井戸に水があふれ、雑賀の衆が騒いでおります'],
        // 12/05 クラウド 紀州：段3 を早く締めるので、段4 に入ってから聞こえないよう 85→34 秒へ
        [34, '人夫頭', '水はまだ上がる！　堰を閉じさせるな！'],
        [65, null, null, () => boat2(rt, F, run)],
      ]);
    }
    if (run.opened !== null && F.weirLift < 2.4) { F.weirLift = Math.min(2.4, F.weirLift + dt * 0.8); F.weir.position.y = W.heightAt(P.weir.x, P.weir.z) + 0.75 + F.weirLift; }
    if (run.opened !== null && near(rt, P.weir, 26)) F.weirGuard += dt;
    // 11/18 17:25 クラウド 紀州の持ち主：act bot「③④で本人の討ち取り0」（6回に3回）。堰の護衛が小舟の衆を先に討ち、本人の斬り合いが無かった。
    //   ④と同じく、小舟の雑賀の侍は本人が二十五歩内に居る間は本人へ打ちかかる（足軽は堰と護衛へ）。命が半分を切ったか退きに入ったら放す
    if ((F._duelT3 = (F._duelT3 || 0) - dt) <= 0 && F.boats.length) {
      F._duelT3 = 0.5;
      const me = rt.player.u, on = me.alive && me.hp >= me.maxHp * 0.5 && !F.boatsWithdrawn, p = me.pos;
      // 11/18 21:20：本人へ打ちかかる者は四人まで（囲まれ過ぎると突けずに下がるだけになる。④と同じ）
      let onMe = 0; for (const u of rt.army.units) if (u.alive && u.team === 1 && u.target === me) onMe++;
      // 12/26 01:35 UTC（act bot 0129 の266秒 ★ まだ同じ）：同じ名の組が分かれて F.boats に入っていない小舟の衆も、本人の十四m 内なら同じく扱う。?ota1226a=0 で前
      const boatUs = [];
      for (const g of F.boats) for (const u of g.units || []) boatUs.push(u);
      if (!OTA1226A_OFF) for (const u of rt.army.units) {
        if (u.team !== 1 || !u.alive || F.boats.includes(u.group)) continue;
        const nm = u.group?.name; if ((nm === '小舟で寄せる雑賀衆' || nm === '松明を持つ雑賀衆') && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 14) boatUs.push(u);
      }
      for (const u of boatUs) {
        if (!u.alive || u.fleeing || u.woundOut) continue;
        // 12/23 09 UTC クラウド t04（act bot --mobile 0857 の343秒 ★「すぐそばの敵が6秒以上なにもしない」＝小舟の衆の足軽が号令 attack・狙い無しで本人の横に立つ）：
        //   狙いの無い足軽・鉄砲も、本人の十m 内なら本人へ打ちかかる（四人までの枠は同じ・数と強さは同じ）。?ota1223i=0 で前
        if (u.type !== 'samurai') {
          // 12/26 01:25 UTC（act bot 0121 の373秒 ★ まだ同じ）：本人の四m 内に立つ狙い無しの足軽は、枠・命の半分にかかわらず本人へ（すぐ横で立ち尽くさせない）。?ota1226a=0 で前
          if (!OTA1226A_OFF && me.alive && !me.noTarget && !u.target && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 4) { u.target = me; u.atk = null; u.aiT = OTA1226B_OFF ? Math.min(u.aiT || 0, 0.3) : Math.max(u.aiT || 0, 1.5); u.moveTo = OTA1226B_OFF ? u.moveTo : null; onMe++; }
          // 12/26 02:20 UTC（act bot 0135 の300秒 ★ まだ同じ・訳[aiT0.1・行無・焦1]）：上で狙いを付けても考え直し（aiT 0.3）が〇・三秒で組の的（focus）の手へ戻して狙いを外し、
          //   見張りが見る時はいつも狙い無しだった。depth_reserve と同じく一・五秒は考え直さずに本人と打ち合わせる（数と強さは同じ）。?ota1226b=0 で前
          else if (!OTA1223I_OFF && on && !u.target && onMe < 4 && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 10) { u.target = me; u.atk = null; u.aiT = Math.min(u.aiT || 0, 0.3); onMe++; }
          // 12/23 11 UTC（act bot 1106 の309秒 ★ 同じ：本人の命が半分を切るか四人の枠が埋まると、狙いの無い足軽が本人の横で立ったまま）：
          //   その時は本人の十四m 内の一番近い味方へ打ちかかる（数と強さは同じ）。?ota1223i=0 で前
          else if (!OTA1223I_OFF && !u.target && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 14) {
            let best = null, bd = 196;
            // 12/26 01 UTC クラウド 紀州の一時間の持ち主（act bot --mobile 0111 の288秒 ★ まだ同じ）：一番近い味方が人夫（civ）・狙えない者だと、
            //   下の見張り（141行）が次の回に狙いを外し、本人の横で狙い無しに戻っていた。狙える味方だけを選び、居なければ十m 内の本人へ（数と強さは同じ）。?ota1226a=0 で前
            for (const a of rt.army.units) { if (!a.alive || a.team !== 0 || a === me || (!OTA1226A_OFF && (a.civ || a.noTarget || a.gone || a.fleeing))) continue; const d = (a.pos.x - u.pos.x) ** 2 + (a.pos.z - u.pos.z) ** 2; if (d < bd) { bd = d; best = a; } }
            // 12/23 21:20 UTC クラウド 紀州の一時間の持ち主（act bot --mobile 2106・2111 の 275・284秒 ★ まだ同じ：本人の十四m 内に味方が居ないと、狙いの無い足軽が本人の三m 横で立つ）：
            //   味方が居なければ本人へ打ちかかる（四人の枠を越えても、すぐ横で立ち尽くすよりよい・数と強さは同じ）。?ota1223j=0 で前
            if (!best && me.alive && !OTA1223J_OFF && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < (OTA1226A_OFF ? 6 : 10)) best = me;
            if (best) { u.target = best; u.atk = null; u.aiT = Math.min(u.aiT || 0, 0.3); }
          }
          continue;
        }
        if (on && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 25) { if (u.target !== me && onMe < 4) { u.target = me; u.atk = null; u.aiT = Math.min(u.aiT || 0, 0.3); onMe++; } }
        else if (u.target === me && !on) { u.target = null; u.aiT = 0; }
      }
      // 12/05 18:10 UTC クラウド 紀州の持ち主（歴史好き bot --mobile 195秒 ★★「まわり35mの25人のうち16人が止まったまま」＝小舟で寄せる雑賀衆 9人が
      //   堰に着いた後、探りの十六歩の内に誰もいないので堰の前で立ち尽くした）：堰に着いて誰とも斬り合っていない舟の衆は、
      //   四十五歩内の一番近い味方（本人が四十歩内なら本人）へ打ちかかる（数・強さは同じ）
      if (!F.boatsWithdrawn) for (const g of F.boats) {
        if (broken(g, 0.35) || g._otPass) continue;   // 本人へ漕ぎ寄せる間（sortieTick が二十四m 内で本人へ掛からせる）は横から下知を変えない
        // 狙いの味方が退く・姿を消す・狙えなくなった後も、古い狙いで小舟が止まらないようにする。
        const c = g.center?.(); if (!c) continue;
        if (g.focus && (!g.focus.alive || g.focus.gone || g.focus.fleeing || g.focus.noTarget || Math.hypot(g.focus.pos.x - c.x, g.focus.pos.z - c.z) > 45)) {
          g.focus = null; move(g, P.weir, true); g._otSk = null;
        }
        if (g.focus) continue;
        // 12/05 21:10 UTC クラウド 紀州の持ち主（歴史好き bot --mobile 215秒 ★★「まわり35mの21人のうち16人が止まったまま」＝小舟の衆9人が
        //   堰へ歩く途中（move）で五秒余り動かずに止まった）：堰に着く前でも、六秒ほど一m も進まなければ同じく近くの味方へ打ちかかる
        const sk = g._otSk; if (!sk || Math.hypot(c.x - sk.x, c.z - sk.z) > 1) g._otSk = { x: c.x, z: c.z, t: rt.t };
        // 近くを通る時に攻撃の下知へ変わった組も、狙いが無ければ同じように救う。
        const stuck = (g.order === 'move' || g.order === 'attack') && rt.t - g._otSk.t > 6;
        if (!stuck && Math.hypot(c.x - P.weir.x, c.z - P.weir.z) > 10) continue;
        // 退いた者や狙えなくなった者を追っている兵は、交戦中に数えない。
        let fighting = false;
        for (const u of g.units || []) {
          const target = u.target;
          if (!u.alive || !target) continue;
          if (!target.alive || target.gone || target.fleeing || target.noTarget || target.civ) { u.target = null; u.atk = null; u.aiT = 0; }
          // 遠くの味方を狙ったまま障害物に詰まった兵は、交戦中とは見なさない。
          else if (!target.isStruct && Math.hypot(target.pos.x - u.pos.x, target.pos.z - u.pos.z) < 12) fighting = true;
        }
        if (fighting) continue;
        let f = me.alive && Math.hypot(p.x - c.x, p.z - c.z) < 40 ? me : null, bd = 45;
        if (!f) for (const u of rt.army.units) {
          if (!u.alive || u.gone || u.team !== 0 || u.fleeing || u.isStruct || u.civ || u.noTarget) continue;
          const d = Math.hypot(u.pos.x - c.x, u.pos.z - c.z); if (d < bd) { bd = d; f = u; }
        }
        if (f) { g.focus = f; g.order = 'attack'; g.dest = null; }
      }
    }
    // 12/12 UTC クラウド 紀州の一時間の持ち主（K780「任務は本人がやらないと進まない」）：act bot --mobile 669秒で段3 の本人の討ち取り0
    //   （一・二の舟を堰の護衛が先に討ち切り、本人は斬らないまま段が進んだ）。二つの舟が崩れても本人の討ち取りが三に満たない時は、
    //   三の舟（多くて二つ）を本人へまっすぐ寄せる（一舟の数・強さは二の舟と同じ）。?ota1212=0 で前
    if (!OTA1212_OFF && run.boat2 && !F.boatsWithdrawn && F.boats.length >= 2 && F.boats.length < 4 && F.boats.every((g) => broken(g, 0.35))
      && (rt.stats?.kills || 0) - (F.s3K0 || 0) < 3 && !(run.boatN > rt.t)) boatMore(rt, F, run);
    // 持ち場を離れていても打ち出しは刻限で退く。戻って守れば次へ進める。
    // 12/20 06:00 UTC クラウド 紀州の一時間の持ち主（act bot --mobile 0547 の二戦目：一の舟が 240秒に本人の前で崩れ、二の舟は輪の外（本人から四十m 余り）から
    //   漕ぎ寄せて 296秒に着くまで本人の二十五m 内 敵0 が四十五秒・段3 の討0）：一の舟が半ば討たれたら（堰を開いて十五秒の後）二の舟を漕ぎ出させ、
    //   一の舟と斬り合う間に着くようにする。一の舟が本人の前を離れて護衛と斬り合う時もあるので、半ばに減らずとも開いて二十二秒で出す（0553 二戦目で 256〜298秒 敵0）。
    //   数・強さ・出る所は同じ。?ota1220b2=0 で前
    if (run.opened !== null && !run.boat2 && F.boats.length === 1 && (OTA1220B2_OFF ? t - run.opened > 30 && broken(F.boats[0], 0.35) : t - run.opened > 15 && (broken(F.boats[0], 0.6) || t - run.opened > 22))) boat2(rt, F, run);
    if (run.opened !== null && t - run.opened > (OTA4_OFF ? 135 : 175)) withdraw(F);
    // 12/05 17:35 UTC クラウド 紀州の持ち主（せっかち bot --mobile 240秒 ★★「66秒、任務札が変わらず敵もいない」＝段3 の七十余秒、右上の一行が一度も変わらなかった）：
    //   千石堀の竹束と同じく、右上の一行に堰までの道のり・小舟の衆の残り・水の満ちるまでを出す（10m・一人・十秒ごとに変わる）
    if (rt.objProgress) {
      const me = rt.player.u.pos, left = F.boats.reduce((n, g) => n + (g.order === 'retreat' || broken(g, 0.35) ? 0 : living(g)), 0);
      const cleared = F.boatsWithdrawn || (F.boats.length >= 2 && F.boats.every((g) => broken(g, 0.35)));
      rt.objProgress('main', run.opened === null ? `堰まで あと${Math.max(0, Math.round(Math.hypot(me.x - P.weir.x, me.z - P.weir.z) / 10) * 10)}m`
        : left ? `小舟の雑賀衆 あと${left}人` : `水が満ちるまで あと${Math.max(0, Math.ceil(((cleared ? (OTA4_OFF ? 60 : 100) : (OTA4_OFF ? 135 : 175)) - (t - run.opened)) / 10) * 10)}秒`);
    }
    return run.opened !== null && F.weirGuard >= 12 && t - run.opened > (OTA4_OFF ? 60 : 100) && ((F.boats.length >= 2 && F.boats.every((g) => broken(g, 0.35))
      && (OTA1212_OFF || F.boats.length >= 4 || (rt.stats?.kills || 0) - (F.s3K0 || 0) >= 3)) || t - run.opened > (OTA4_OFF ? 135 : 175));
  },
  leave(rt, F) { withdraw(F); },
  foes: (rt) => rt.flags.boats,
  max: Infinity, // 開く前の待ち時間で、小舟の迎撃を飛ばさない。
};

// 二の舟（松明の衆）。12/05 05:05 UTC クラウド 紀州の持ち主：中学生 bot（--mobile）で一の舟を討ち切った 228秒から二の舟の 260秒まで、
//   堰の前で敵も印も無く三十秒余り立った（「迷い」81秒の一つ）。一の舟が崩れたら刻限を待たずに二の舟を出す（数・強さは同じ）
function boat2(rt, F, run) {
  if (F.step !== 3 || F.weirRun !== run || F.boatsWithdrawn || run.boat2) return;
  run.boat2 = true;
  rt.say('足軽', 'また小舟が来る！　松明を持っておるぞ！', 4);
  const g = rt.army.groups.find((g) => g.team === 1 && g.name === '松明を持つ雑賀衆' && !g.routed && g.order !== 'retreat' && !broken(g, 0.35)) || troops(rt, false, '松明を持つ雑賀衆', boatAt({ x: -40, z: -14 }, rt), [{ type: 'ashigaru', n: 8 }, { type: 'samurai', n: 2 }], SAIKA, { free: true, aggro: 18 });
  F.boats.push(g);
  if (!toMe(g, rt)) { g._otSk = null; move(g, P.weir, true); if (!g._otSeen) { g._otSeen = true; sortie(g, rt); } }
  if (!K1212B) for (const u of g.units || []) u.takeNonPlayer = 0.35;
}

// 三の舟（12/12 K780）：本人が堰の前で斬り合えるよう、本人を狙って寄せる。八秒あけて一つずつ
function boatMore(rt, F, run) {
  run.boatN = rt.t + 8;
  rt.say('足軽', F.boats.length >= 3 ? 'まだ舟が来る！　こっちへ漕いで来るぞ！' : '三の舟じゃ！　こっちへ漕いで来る！', 3.5);
  const me = rt.player.u, g = troops(rt, false, '小舟で寄せる雑賀衆', boatAt({ x: F.boats.length % 2 ? -40 : -30, z: F.boats.length % 2 ? -14 : -26 }, rt), [{ type: 'ashigaru', n: 8 }, { type: 'samurai', n: 2 }], SAIKA, { free: true, aggro: 18 });
  g._otSk = null; F.boats.push(g);
  for (const u of g.units) u.takeNonPlayer = 0.35;   // 護衛に先に討ち切られないよう、味方の刃では浅手だけ
  if (me.alive) { g.focus = me; g.order = 'attack'; g.dest = null; sortie(g, rt, true); } else { move(g, P.weir, true); sortie(g, rt); }
}

function withdraw(F) {
  if (F.boatsWithdrawn) return;
  F.boatsWithdrawn = true;
  for (const g of F.boats || []) { g.noRout = false; g.morale = 0; g.focus = null; for (const u of g.units || []) { u.target = null; u.atk = null; } move(g, { x: P.gate.x, z: P.gate.z - 8 }); g.order = 'retreat'; }
}
