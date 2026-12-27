// ======================================================================
// 手取川の戦い　最後の段「追手を振り切る」（約12〜13分。b_tedorigawa.js の south の後、win の前に入れる）
// 史実：渡った柴田勢は南へ退き、御幸塚・大聖寺に兵を残して帰陣した。上杉勢は川を越えて深追いはしなかった。
// 遊び：南岸の殿を果たすと、濁流を押し渡った上杉の騎馬が数騎、背後から追いすがる。南の退き口の旗まで退く（追いつかれたら払う）。
//   退き口の旗へ着いてから戦の終わりへ進む。待つだけでは退いた働きにしない。
// ======================================================================
import { enemyGroup } from '../bhelp.js';
import { uS, uC } from '../b_mid.js';
import { sfx } from '../audio.js';
import { nobori } from '../props.js';

// 戦えなくなった兵や隊の空いた中心へ、追手の印を残さない。
const pursuing = (u) => u.alive && !(u.hp <= 0) && !u.dying && !u.gone && !u.fleeing && !u.woundOut &&
  !u.rearWound && !u.downed && !u.dragging && !u.noTarget && !u.group?.routed;

// 12/27 01:00 UTC クラウド 手取川の一時間の持ち主：振り切りの段に入ってから騎馬を立てると、新しい組は戦場の北の端の群れから出て（spawn_hide・kaito 12/14）
//   本人まで 260m あり、旗に着いた本人へ四十五秒たっても百m 届かなかった（POSLOG の照らし 0047 三本）。一つ前の『退き道の旗』の段の入りに立て、
//   北岸の浅瀬の北口で構えて待たせる（寄せない）。振り切りの段に入ったらそこから浅瀬を渡って追わせる（?k1227tdfc=0 で前）
const FC_OFF = typeof location !== 'undefined' && /[?&]k1227tdfc=0(&|$)/.test(location.search);
export function stage(rt, ctx) {
  const F = rt.flags;
  if (FC_OFF || F._furiCav) return;
  const { dress, UESUGI, FORD } = ctx;
  const g = enemyGroup(rt, { name: '浅瀬へ寄せる上杉の騎馬', anchor: { x: FORD.x + 6, z: FORD.z - 12 }, facing: 0, width: 4, order: 'hold', aggro: 6, seekRange: 6, morale: 80, faction: 'uesugi', fleeDir: { x: 0, z: -1 } },
    dress([uS(1, { horse: true }), uC(3)], UESUGI));
  g.noHunt = true;
  F._furiCav = g;
}
export function install(rt, ctx) {
  const F = rt.flags;
  const { dress, UESUGI, SOUTH, FORD, next } = ctx;
  const FLAG = { x: SOUTH.x, z: SOUTH.z + 62, name: '南の退き口の旗', action: '南の退き口の旗まで退け' };
  let done = false, tick = 0, landed = false, rallySlot = 0;
  // 遠くに取り残された一人を列の頭が待ち続けず、退き口で隊列を立て直す。
  const retreatWithoutTailWait = (g) => {
    g._tailCheckAt = Infinity; g._tailLag = 0; g._waitT = 0;
    g.onArrive = (q) => {
      q._tailCheckAt = 0; q._tailLag = 0; q._waitT = 0;
      // 退却中だけ交戦を避け、旗で列を組んだ後は追手に応じる。
      q.retreatOnly = false;
      q.order = 'hold'; q.facing = Math.PI; q.formation = 'yari';
    };
  };
  // 生存の印が落ちる前の命切れや、重傷の札の間も退却の処理を止める。
  const stopped = () => F.ending || rt.over || !rt.player.u.alive || rt.player.u.hp <= 0 || rt.result?.down;
  rt.scene.add(nobori(rt.world, FLAG.x, FLAG.z, 'oda', 5));
  rt.setPhase('furikiru');
  rt.obj('main', '南の退き口の旗まで退け', 'main');
  rt.objProgress('main', '');
  rt.marker('furikiru', FLAG, '南の退き口の旗', { h: 3, guideAlways: true, guidePriority: 450 });
  rt.say('柴田勝家', '南の旗へ退け！　そこで列を組み直せ！', 4);
  // 12/12 22:10 UTC クラウド手取川の持ち主（act bot --mobile 描かず 2011・2021：振り切りの段の入りで、退き道の旗の波の残り
  //   『土手を越える上杉勢』『追いすがる上杉の殿』が段を跨いで本人を追い、旗へ走る背を囲んで 455〜603秒に倒れた）：
  //   退き道の段の入り（tedoFallBack）と同じく、残った追手の名の無い兵を一度引かせ、組の立て直しの見張りを十二秒止める。
  //   史実も上杉勢は川を越えて深追いせず、追いすがるのは下の騎馬の数騎だけ（?k1212tdfk=0 で前）。
  if (!/[?&]k1212tdfk=0(&|$)/.test(location.search)) {
    const fr = rt.army.time + 12;
    for (const g of F.pursuit || []) if (g.tedoActive && !g.tedoBow && !g.routed) for (const u of g.units)
      if (u.alive && !u.gone && !u.name && u.type !== 'busho') { u.fleeing = true; u.target = null; u.squadRallyCheck = fr; u.squadRallySince = null; u.squadRallyTo = null; }
    const P = rt.player.u;
    P.graceUntil = Math.max(P.graceUntil || 0, rt.army.time + 4);
  }
  // 味方の殿の列も南へ
  for (const g of [F.rear, F.rgun, ...(rt.squadGroups || [])]) if (g && g.count && !g.routed) {
    g.fixed = false; g.retreatOnly = true; g.order = 'path'; g.path = [[FLAG.x + (g.id % 3) * 4 - 4, FLAG.z - 4]]; g.pathIdx = 0;
    // 12/05 12:10 UTC クラウド手取川の持ち主（描かずの数え 395〜419秒：南岸から旗へ退く本人の十五m 内の味方 0〜1人・四十m 内の上杉 70〜190人）：
    //   本人の組は本人と同じ足（駆け足 3.4）で退く。殿の列（rear・rgun）は今まで通り 2.4
    g.speed = (rt.squadGroups || []).includes(g) ? 3.4 : 2.4;
    retreatWithoutTailWait(g);
  }
  // 11/18 290秒の写真：南岸で受け取る三組（約四十六人・旗）が水際に残り、本人だけが暗い野を一人で退いていた。
  //   三組も本人と同じ足で退き口の旗の左右へ退き、北を向いて列を組み直す（崩れずに退く柴田勢の塊を本人の脇に）。
  // 11/18 クラウド（act bot の描かずの測り）：濁流を渡り切った二列（F.fordColumn）は南岸 z≈40 で北を向いて立ったまま残り、
  //   本人が退いた後に上杉の追手に一人ずつ討たれた（十二人→二人）。本人の後ろに誰も退いて来ない野になっていた。
  //   二列も同じ時に退き口の旗の手前へ退き、退く柴田勢の流れを本人の前後に作る。
  const RET = [[-12, 8], [12, 8], [-2, 14], [6, 20], [-8, 22]];
  [...(F.southWall || []), ...(F.fordColumn || [])].forEach((g, i) => {
    if (!g || !g.count || g.routed) return;
    const [ox, oz] = RET[i] || [(i % 2 ? 1 : -1) * 10, 26];
    g.fixed = false; g.retreatOnly = true; g.order = 'path'; g.pathIdx = 0; g.speed = 3.2; g.formation = 'column'; g.colW = 3;
    g.path = [[FLAG.x + ox, FLAG.z - oz]];
    retreatWithoutTailWait(g);
  });
  // 北岸から浅瀬へ寄せる上杉の騎馬（数騎）。南岸への到着は下で確かめる。
  // 12/27 00:50 UTC クラウド 手取川の一時間の持ち主（K1497 易しすぎ・act bot 2338・2351：この段は退き道の旗から三十二歩の歩きだけで〔済〕まで 8〜22秒。
  //   騎馬は北岸の浅瀬の北口 (6,-18) に attack・seek 50 で立ち、K712 で 240m 北の奥へ移されて本人の 80m 外のまま一度も寄せなかった）：
  //   騎馬は本人の 125m 先（霧の奥・K712 の「新しい波は120mより遠く」の通り）の北岸に立て、浅瀬の道を通って退き口の旗の手前まで追わせる。
  //   旗に着いても、追いすがる騎馬を払うまで（討つ・崩す）は済にしない。騎馬が来ない時も旗に着いて四十五秒で済（兵の数・強さは同じ・?k1227tdfc=0 で前）
  const FC = !FC_OFF;
  let C = null, arrivedT = null;
  // 出たばかりで霧の奥に伏せている（gone）騎馬も、まだ追う者に数える
  const cavLeft = () => !!C && C.count > 0 && !C.routed && C.units.some((u) => u.alive && !(u.hp <= 0) && !u.dying && !u.fleeing && !u.woundOut);
  const staged = FC && F._furiCav && F._furiCav.count > 0 && !F._furiCav.routed ? F._furiCav : null;
  rt.after(staged ? 0.5 : FC ? 2 : 8, () => {
    if (done || stopped()) return;
    const P0 = rt.player.u.pos;
    if (staged) {
      // 構えて待っていた騎馬を、浅瀬の道で退き口の旗の手前まで追わせる
      staged.noHunt = false; staged.stay = false; staged._hideWalk = null;
      Object.assign(staged, { order: 'path', path: [[FORD.x + 6, FORD.z - 8], [3, FORD.z + 10], [4, SOUTH.z - 4], [FLAG.x, FLAG.z - 12]], pathIdx: 0, aggro: 14, seekRange: 14 });
      staged.speed = Math.max(staged.speed || 0, 4);
      staged.onArrive = (q) => { q.order = 'attack'; q.anchor = { x: FLAG.x, z: FLAG.z - 12 }; q.aggro = 60; q.seekRange = 60; };
    }
    C = staged || (FC ? enemyGroup(rt, { name: '浅瀬へ寄せる上杉の騎馬', anchor: { x: FORD.x + 6, z: Math.min(FORD.z - 14, P0.z - 125) }, fixed: true, facing: 0, width: 4, order: 'path',
      path: [[FORD.x + 6, FORD.z - 8], [3, FORD.z + 10], [4, SOUTH.z - 4], [FLAG.x, FLAG.z - 12]], pathIdx: 0, speed: 4,
      onArrive: (q) => { q.order = 'attack'; q.anchor = { x: FLAG.x, z: FLAG.z - 12 }; q.aggro = 60; q.seekRange = 60; },
      aggro: 14, seekRange: 14, morale: 80, faction: 'uesugi', fleeDir: { x: 0, z: -1 } }, dress([uS(1, { horse: true }), uC(3)], UESUGI))
      : enemyGroup(rt, { name: '浅瀬へ寄せる上杉の騎馬', anchor: { x: FORD.x + 6, z: FORD.z + 8 }, facing: 0, width: 4, order: 'attack', aggro: 40, seekRange: 50, morale: 80, faction: 'uesugi', fleeDir: { x: 0, z: -1 } },
      dress([uS(1, { horse: true }), uC(3)], UESUGI)));
    sfx('hooves', 1);
    rt.say('足軽', '浅瀬に上杉の騎馬じゃ！　南の旗まで退け！', 3.5);
    // 11/28 クラウド手取川（act bot 770〜777秒・5回）：頭上の印が川の中（歩けない所）の騎馬に付き、本人がその印へ寄って詰まった。
    //   印は岸へ上がった騎馬だけに付ける（川の中の騎馬は馬の音と台詞で知らせ、退き口の旗のピンを先に）。
    rt.marker('furikiruC', () => C?.units.find((u) => pursuing(u) && u.pos.z >= SOUTH.z - 8 && !rt.world.inWaterAt(u.pos.x, u.pos.z))?.pos || null, '上杉の騎馬', { red: true, group: C });
  });
  return {
    target: FLAG,
    update(dt) {
      if (done || stopped()) return;
      if ((tick -= dt) > 0) return;
      tick = 0.5;
      const p = rt.player.u.pos, d = Math.hypot(p.x - FLAG.x, p.z - FLAG.z);
      // 12/05 12:00 UTC クラウド手取川の持ち主（描かずの数え・420秒の写真：退き口の段で布陣の表の『滝川の後詰』『前田利家の後備え』が攻め（attack）のまま
      //   北の川へ戻って行き、旗の所の本人の十五m 内の味方が 90→3人、暗い野に一人で立った）：退く段なので、旗の七十m 内の味方の攻めの備は
      //   旗の北の二十〜三十二m に北を向いて列を組み直す（斬り合い中の兵はそのまま・兵は足さない）。史実も柴田勢は南へ退いて陣を組み直した
      if ((F._furiHoldAt || 0) <= rt.t) {
        F._furiHoldAt = rt.t + 2;
        for (const g of rt.army.groups) {
          if (g.team !== 0 || !g.count || g.routed || g.order !== 'attack' || g.isPlayerSquad || g === F.rear || g === F.rgun || g._furiHold || g === rt.player.u.group || (rt.squadGroups || []).includes(g)) continue;
          const c = g.center(); if (Math.hypot(c.x - FLAG.x, c.z - FLAG.z) > 70) continue;
          g._furiHold = true; g.focus = null; g.aggro = 0; g.seekRange = 8; g.fixed = false;
          // 後から着いた組も、先に下がった組と違う持ち場へ送る。
          const i = rallySlot++, ax = FLAG.x + ((i % 5) - 2) * 9, az = FLAG.z - 20 - Math.floor(i / 5) * 12;
          g.order = 'path'; g.path = [[ax, az]]; g.pathIdx = 0; g.speed = Math.max(g.speed || 0, 2.4);
          retreatWithoutTailWait(g);
        }
      }
      // 浅瀬で止まった騎馬を、南岸まで渡ったと告げない。
      if (!landed && C?.units.some((u) => pursuing(u) && u.pos.z >= SOUTH.z - 8 && !rt.world.inWaterAt(u.pos.x, u.pos.z))) {
        landed = true;
        rt.say('足軽', '騎馬が川を渡ってくる！　追いつかれるぞ！', 3.5);
      }
      rt.objProgress('main', d >= 9 ? `退き口の旗まで約${Math.ceil(d / 5) * 5}歩` : '');
      // 馬で早く着いた者にも、案内にない二十秒の待機を求めない。
      // 実際の到着と、その後の三秒の生存をもって退却を終える。
      // 旗に着いた後、追いすがる騎馬が残る間は済にしない（払えば済・四十五秒で済）。払う間に旗から二十五歩までは離れてよい
      let ready = d < 9;
      if (FC) {
        // 照らしの記録（POSLOG_X で読む）：騎馬の残り・本人との近さ・初めて十五歩内に来た秒
        if (C) { const I = F._fcInfo || (F._fcInfo = { t0: rt.t }); let m = 1e9; for (const u of C.units) if (u.alive) m = Math.min(m, Math.hypot(u.pos.x - p.x, u.pos.z - p.z));
          I.n = C.units.filter((u) => u.alive).length; I.dmin = Math.round(m); if (m < 15 && I.near == null) I.near = Math.round(rt.t - I.t0); I.arr = arrivedT == null ? null : Math.round(arrivedT - I.t0); I.ord = C.order; }
        // 浅瀬を渡って本人の四十五歩内まで来た騎馬は、道の終わりを待たず本人へ掛かる（0102・0103：道のまま三十六〜三十九歩で止まり四十五秒の刻限で済になった）
        if (C && C.order === 'path' && F._fcInfo?.dmin < 45) { C.order = 'attack'; C.anchor = { x: p.x, z: p.z }; C.aggro = 60; C.seekRange = 60; C.focus = null; }
        if (d < 9 && arrivedT == null) {
          arrivedT = rt.t;
          if (!C || cavLeft()) { rt.say('組頭', '騎馬が追ってくる！　旗の前で槍をそろえて払え！', 3.5); sfx('hooves', 1); }
        }
        ready = arrivedT != null && d < 25 && (rt.t - arrivedT >= 45 || !!C && !cavLeft());
      }
      if (ready) {
        done = true; F.furikiruDone = true;
        // 本人が先に旗へ着いても、まだ退く途中の列には後尾待ちを戻さない。
        // 各隊が自分の持ち場に着いた時に onArrive で戻す。
        rt.unmark('furikiru'); rt.unmark('furikiruC');
        // K674（11/26 クラウドせ）：旗に着いても「南の退き口の旗まで退け」が済にならず、勝った後の続きの段の三百秒ずっと右上に二行目で残った（act bot）→ 着いた所で済にする
        rt.objDone('main');
        // 南岸の前の波も追撃を続けていた。旗に着いたら騎馬と一緒に追撃を終える。
        // 敗走させず、川を越えた隊は浅瀬を通って引き返す。
        for (const g of [...(F.pursuit || []), C]) {
          if (!g || !g.count || g.routed || (g !== C && (!g.tedoActive || g.tedoBow))) continue;
          g.focus = null; g.noHunt = true; g.fixed = false; g.retreatOnly = true;
          g.aggro = 0; g.seekRange = 0;
          // まだ浅瀬や北岸にいる騎馬を、退く下知で南岸へ呼び込まない。
          // 南岸まで来た隊だけ浅瀬の南口を経由し、ほかは北口へ引き返す。
          const c = g.center();
          g.order = 'path'; g.path = c.z > SOUTH.z - 4 ?
            [[4, SOUTH.z - 4], [3, FORD.z + 10], [FORD.x + 6, FORD.z - 8]] :
            [[FORD.x + 6, FORD.z - 8]]; g.pathIdx = 0;
          g.onArrive = (q) => { q.order = 'hold'; q.facing = 0; };
          for (const u of g.units) if (u.alive) {
            u.target = null; u.pullUntil = rt.army.time; u.watch = null; u.moveTo = null;
          }
        }
        if (ready) rt.award((t) => t.side.push('追いすがる上杉の騎馬を振り切り、南の退き口へ退いた'), '追手を振り切った');
        // 引き返す道を命じた直後には、まだ川へ戻り終えていない。
        rt.say('組頭', '南の旗まで退いた。列を組み直せ！', 3.5);
        rt.after(3, () => {
          if (stopped()) return;
          // 次の務めが始まった後まで、済んだ退却の札を残さない。
          rt.objRemove('main');
          next();
        });
      }
    },
  };
}
