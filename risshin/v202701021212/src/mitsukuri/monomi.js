// ======================================================================
// 箕作城 15分の構成（docs/oda15_plan_1108.md 6）　①「六角領侵攻・城を遠景・藤吉郎隊／丹羽隊と合流」（0〜3分）
// 寄せの前に、麓の物見の場へ上がって城の構えを見る。着いたら必ず何かが起きる（kaito 11/8）：
//   城の三段の構えが見え（三の郭・二の丸・本丸の旗）、六角の物見の小勢が脇から斬りかかる。
//   追い払うと丹羽の手が後ろから着き、法螺貝で総懸かり（climb）へ移る。
// 呼び方：b_mitsukuri.js の setup の終わりで start(rt, ctx, done)。
// ======================================================================
import { MAWARI } from '../pin_mawari.js';
import * as DP from '../b_depth.js';
import { depthStart } from '../b_depth.js';
import { siegeFighter } from '../siege_zones.js';
// 12/28 K1756-81：物見の段の詰みの抜け（既定は切・?k1756o1=1 で入）
const K1756O1 = !/[?&]k1756o1=0(&|$)/.test(typeof location === 'undefined' ? '' : location.search);

export function start(rt, ctx, done) {
  const F = rt.flags;
  if (F.k15Monomi) return;
  F.k15Monomi = 'on';
  const { SPOT } = ctx;
  // 物見の小勢は三の郭の柵（z=-44）より手前の中央道から寄せる。
  // 十八〜二十ｍ奥では柵の内へ出てしまい、物見の兵に城内用の道案内が無いため届かなかった。
  // 11/20 クラウド（④湧き出し：物見の場へ着いた時、物見・後詰・木下の手が本人の三〜八 m で急に現れていた＝67人）：
  //   物見と後詰は戦の始めから脇の藪に伏せて置き（段が来たら起こす）、木下の手も始めに大手道へ並べる。減った時の継ぎ足しは大手道の六十余 m 下から登らせる
  const c2 = { ...ctx, scale: 1.2 };
  const SCOUT = { name: '六角の物見', from: { x: SPOT.x - 1, z: SPOT.z - 6 }, width: 6, list: [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 6 }, { type: 'bow', n: 1 }], mass: 0 };
  const BACK = { name: '六角の物見の後詰', from: { x: SPOT.x + 1, z: SPOT.z - 8 }, width: 5, list: [{ type: 'ashigaru', n: 5 }, { type: 'gun', n: 1 }], mass: 0 };
  try {
    F.k15Scout = DP.preFoes(rt, c2, SPOT, SCOUT, { crouch: true });
    F.k15Back = DP.preFoes(rt, c2, SPOT, BACK, { crouch: true });
    const g = DP.aidNow(rt, c2, true); if (g) c2.prepareAid?.(g);
    // 12/11 クラウド jolly（kaito_play_1211 の17「自分は何もしていないのに任務が済む」）：伏せた物見は物見の場 (0,-30) に立つ木下の仕寄りの六m 脇で、
    //   開戦八秒で味方に討たれ、本人が着いた時には「脇の藪から六角の物見じゃ！」の相手がいなかった→段が来るまで味方の的にしない（?k1211mi=0 で前）
    if (!/[?&]k1211mi=0(&|$)/.test(typeof location === 'undefined' ? '' : location.search)) for (const q of [F.k15Scout, F.k15Back]) for (const u of q?.units || []) { u.noTarget = true; u._k1211Hide = true; }
  } catch (e) { /* 置けなければ段の始めに出す */ }
  const wake = (q) => { for (const u of q?.units || []) if (u._k1211Hide) { u.noTarget = false; u._k1211Hide = false; } return q; };
  depthStart(rt, c2, [
    DP.rest({ dur: 4, heal: 0, banner: ['南近江・六角領', '上洛の道をふさぐ箕作城'],
      say: [['木下藤吉郎', '寄せる前に城の構えを見よ。物見の場へ上がれ', 3.4]] }),
    DP.move({
      to: SPOT, r: 5, label: '物見の場', obj: '物見の場へ上がり、城の構えを見よ', max: 70,
      ambush: { d: 10, title: '城の構えが見えた', sub: '坂の柵・二の丸の木戸・山上の本丸', say: ['足軽', '脇の藪から六角の物見が来るぞ！'],
        foes: () => [{ ...SCOUT, adopt: () => wake(F.k15Scout) }] },
      onEnd: (rt2) => {
        // 三段の構えは実物の旗と使番で伝え、次の行き先に三つの印を重ねない。
        rt2.say('使番', '守りは三段です。坂に柵、二の丸に木戸、山上に本丸が見えます！', 3.8);
      },
    }),
    DP.fight({
      // 増援のない物見戦に、共通の七分の増援待ちを適用しない。
      at: SPOT, title: '六角の物見', sub: '脇から寄せる小勢', obj: '六角の物見を追い払え', max: 100, limit: 100, noRefill: true,
      foes: () => [{ ...BACK, adopt: () => wake(F.k15Back) }],
      reward: '六角の物見を追い払った',
    }),
    DP.rest({ dur: 6, heal: 0.25, banner: ['丹羽の手、着到', '四方から寄せる'],
      say: [['丹羽長秀', '丹羽の手、ただいま着いた。わしらは東の口から寄せる', 3.4], ['木下藤吉郎', 'よし、総懸かりじゃ。持ち場へ戻れ', 2.8]] }),
  ].map((s) => {
    // 物見へ着かないまま待ち時間だけで合流・総懸かりを済ませない。
    // 移動は到着、迎撃は敵の撤退を確かめる。休息の短い待ちは残す。
    if (s.kind === 'move' || s.kind === 'fight') {
      const start = s.start;
      s.start = (rt2, C, m, context) => {
        start(rt2, C, m, context);
        context.prepareAid?.(context.aidG);
      };
      s.idleAdvance = false;
      // 共通の四分・七分の打ち切りも外す。未到着や迎撃中を時間だけで済ませない。
      s.noHardCap = true;
      // 12/28 K1756-81：迎撃の上限を Infinity にすると、共通の務めの時計（k1489_task.js taskOf）の lose も Infinity になり、
      //   本人が残る物見（崖の上・塀の陰）を二人討てない間、段が永久に閉じなかった（描く一本 13 分・PC 10 分）。
      //   ?k1756o1=1 の時は迎撃だけ元の上限（百秒）を残す＝百秒で寄せを本人へ向かわせ、四分（OWARI_MIN）たって戦っている本人は次へ・何もしない本人は負け（K1497）
      s.limit = K1756O1 && s.kind === 'fight' ? 100 : Infinity;
    }
    if (s.kind === 'move' || s.kind === 'fight') {
      const tick = s.tick;
      // 到着直後の待ち伏せは迎撃する。ただし、残兵探しで物見の段を終わらなくしない。
      s.tick = (rt2, C, m, context, el, dt) => {
        const finished = tick(rt2, C, m, context, el, dt);
        // 待ち伏せで後から出る物見にも、箕作の山道案内を適用する。
        // 直進で切岸へ寄せると、九十九折りの外で重なって動けなくなる。
        for (const g of C.groups) g._sanCastleRoad = true;
        // 移動は実際の到着から六十秒、後詰との戦いは九十秒で寄せを打ち切る。
        // 未到着のまま次へ飛ばさず、残兵を実際に退かせてから合流する。
        const retreat = s.kind === 'move' ? C.arr && el - C.arrT >= 60 : el >= 90;
        // K1756-81（12/29）：九十秒の後は毎コマ全員を逃がすので、共通の手（b_depth.js task89More）が本人の前へ寄せる「残り」の組も出た途端に逃げ、
        //   二人討つ務めが満ちずに 411 秒止まって負けた（討ち取り 0）。本人の務めが済むまで「残り」は逃がさない。?k1756mw=0 で前
        const nokori = (g) => MAWARI && g._k89m && !C.k89?.ok;
        if (retreat) for (const g of C.groups) {
          if (g.routed || nokori(g)) continue;
          g.noRout = false;
          g.morale = 0;
          g.routed = true;
          g.order = 'flee';
        }
        // 物見の行き先を敵の平均位置へ替えない。柵や石段の向こうの
        // 平均点を追うと、物見へ着かないまま坂の下で止まってしまう。
        if (s.kind === 'move') C.goal = SPOT;
        // 一度物見へ来てから離れた場合も、仲間の迎撃だけで合流を済ませない。
        // 組の平均位置は斜面や柵の中に落ちるため、敵が退いた後は物見の場へ戻す。
        const p = rt2.player.u.pos;
        // 石段の下や上階から水平距離だけ近づいても、物見へ着いたことにしない。
        // 11/15 K338：物見の兵と打ち合って台の奥（3,-38・8.5m 先・同じ高さ）へ押されると、5m では戻れず18分止まった（act bot）。台の上の 10m 内なら着いた事に
        // 11/16 owner-2：物見の場を通り越して三の郭の柵の手前（城の側・z の小さい方）まで登ると、城の構えは見えているのに
        //   五歩内へ戻るまで段が終わらず、総懸かりが始まらないまま期限で負けた（act bot・(8,-47) で百二十秒以上）。坂の上へ越えた時も着いた事にする
        const pastSpot = rt2.player.u.alive && p.z < SPOT.z - 3 && p.z > SPOT.z - 40 && Math.abs(p.x - SPOT.x) < 30;
        // 11/21 クラウド k365-cloud-16（act bot 二回に一回、物見の場の四m 脇 (-4,-29) に立ったまま十八分止まり失敗）：物見の場 (0,-30) は小高く 198.0m、
        //   脇の道は 195.8〜196.0m で高さの差が二m ちょうど＝着いた事にならず、bot も本人の目にも着いている所で段が進まなかった。六m 内は三m の差まで着いた事に
        const spotD = Math.hypot(p.x - SPOT.x, p.z - SPOT.z);
        // 11/20 owner-2：物見の場の四m 脇は二・一m 低く（坂）、二m では着いた事にならず段が十八分止まった（act bot 2回）→ 2.6m
        // 12/28 K1756-81（文句表：描く一本で「六角の物見を追い払え」が十三分・PC で十分進まない。払う相手は残り一、二人。
        //   崖の角で本人と味方の列が固まり、物見の場の十 m 内へ戻れず、段の済みが本人の位置だけで止まっていた）：
        //   迎撃（fight）は移動の段で一度物見の場に着いた後の段なので、物見の場から四十 m 内なら高さを問わず着いた事にする。?k1756o1=1 の時だけ
        const k1756 = s.kind === 'fight' && K1756O1;
        const atSpot = pastSpot || (k1756 && rt2.player.u.alive && spotD < 40) || spotD < 10 &&
          Math.abs(p.y - rt2.world.heightAt(SPOT.x, SPOT.z)) < (spotD < 6 ? 3 : 2.6);
        if (!rt2.player.u.alive || !atSpot) {
          C.goal = SPOT;
          // 共通の移動は初回の到着で印を消す。迎撃中に離れた時は
          // 戻る場所の印を復帰させ、到着するまで残す。
          if ((C.arr || s.kind === 'fight') && !C.mkReturnMark) {
            rt2.marker('dp', SPOT, '物見の場', { h: 3 });
            C.mkReturnMark = true;
          }
          return false;
        }
        if (C.mkReturnMark) { rt2.unmark('dp'); C.mkReturnMark = false; }
        if (s.kind === 'move' && !finished && !pastSpot) return false;
        if (s.kind === 'fight' && C.later.length) return false;
        // 期限で迎撃済みにする前に、上で残兵へ退却を命じる。
        // 退却前の十秒間に段だけ終わり、戦える物見を残さない。
        for (const g of C.groups) {
          if (g.routed || nokori(g)) continue;
          // 重傷・倒れた物見は迎撃済み。生存数だけでは三人以上残ると永久に止まる。
          let fighting = 0;
          // 11/17 owner-2：物見の後詰が西の遠く (-116,19) へ迷い出て戻れず、段が終わらず期限で負けた。物見の場から五十歩より遠い兵は待たない
          for (const u of g.units) if (siegeFighter(u) && Math.hypot(u.pos.x - SPOT.x, u.pos.z - SPOT.z) < 50 && ++fighting > 2) return false;
        }
        // 少数を追い回させず、実際に退かせてから迎撃済みにする。
        // 全組を調べ終える前に退かせると、別の組が戦っている最中に逃げ始める。
        for (const g of C.groups) if (!g.routed && g.count > 0 && !nokori(g)) {
          g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee';
        }
        return true;
      };
    }
    return s;
  }), () => { F.k15Monomi = 'done'; done(); });
}
