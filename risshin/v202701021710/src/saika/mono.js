// ======================================================================
// 雑賀攻め・小雑賀川　始まりの段「川べりの物見」（0〜2分。b_saika.js の setup の終わりから入れる）
// 史実：堀秀政らの山手の勢は小雑賀川に着いたが、対岸は高い岸で、柵の内から雑賀の鉄砲が狙っていた（信長公記巻十）。
// 遊び：川上の物見の場（竹束の脇）へ寄ると、対岸の柵に並ぶ鉄砲が見え（赤い印）、一斉に撃って来る。
//   続いて川上の浅瀬から雑賀の小組が渡って来るので、杭抜き組の前で払う。払い終えてから杭抜きの段へ。
//   物見に着いたら必ず何か起きる（kaito 11/8）。字は出さない：赤い印・硝煙・寄せる小組で分からせる。
// ======================================================================
import { enemyGroup } from '../bhelp.js';
import { sfx } from '../audio.js';

// 本筋の残兵判定とそろえ、倒れた者・後送された者・敗走した組を追わせない。
const ready = (u) => u.alive && !u.gone && !u.dying && !u.fleeing && !u.woundOut && !u.rearWound && !u.downed && !u.group?.routed;

const LOOK = { x: -4, z: -18 };   // 物見の場（川べりの竹束の脇）
// 12/27 09:30 UTC クラウド 雑賀の持ち主（K781・K1497・描かずの跡 _saika_monotrace 五本）：川上から渡る小組は七人の組だが、立てる十秒には
//   本物の兵が上限（REALCAP_Q 150）に届いていて、名の無い兵が下限の二人（侍一・足軽一）に削られていた。本人は二人を十〜二十秒で払い終え、
//   一人を追って二十秒うろつく回もあった（act bot「簡単すぎる」・0904 の 43秒「着いても何も起きず」）。この組だけ上限を越えても書いた七人を出す
//   （共通の capKeep・孫一の手と同じ手。携帯は scaleTight で六人・兵の上限 250 の内）。?k1227mr=0 で前
const K1227MR = !(typeof location !== 'undefined' && /[?&]k1227mr=0(&|$)/.test(location.search));

export function install(rt, ctx) {
  const F = rt.flags;
  const { dress, SAIKA, next, missionText } = ctx;
  let seen = false, raid = null, raidT = 0, done = false, tick = 0;
  // 敵の印がまだ無い間も、物見の場所を案内する。
  F.monoLook = LOOK;
  rt.setPhase('mono');
  rt.unmark('goal');
  rt.obj('main', missionText, 'main', true);
  rt.marker('mono', LOOK, '川上の物見の場', { h: 3, guideAlways: true, guidePriority: 400 });
  rt.after(9, () => { if (!seen && !done) rt.say('堀秀政', '向こう岸の柵の数を見て参れ。頭を上げすぎるな', 4); });

  const reveal = () => {
    seen = true;
    rt.unmark('mono');
    sfx('volley', 1);
    (F.gunPosts || []).forEach((g, i) => rt.marker('monoGun' + i, () => (g.routed || !g.count ? null : g.center()), '柵の鉄砲', { red: true, group: g }));
    rt.after(10, () => (F.gunPosts || []).forEach((g, i) => rt.unmark('monoGun' + i)));
    rt.say('組頭', '柵の内に鉄砲がずらりと並んでおる！　伏せよ！', 3.5);
    rt.award((t) => t.side.push('川べりの物見で、対岸の鉄砲の並びを見届けた'), '対岸の鉄砲の並びを見た');
    // 川上の浅瀬から雑賀の小組が渡って来る（杭抜き組を狙う）
    rt.after(6, () => {
      if (done || F.ending || rt.over) return;
      // 11/17 持ち主：前は西岸の川床（-30,-46）から浅瀬を渡って約八十秒歩き、本人のそばに着いた所で
      //   九十秒の退きの刻限に入り、一度も斬り合わず去っていた（討ち取り5・「斬り合う相手が少ない」）。
      //   浅瀬を渡り終えた東岸の川上（竹束の陰）に伏せていた組が、物見に気づいて寄せる形にする。
      raid = enemyGroup(rt, { faction: 'saika', name: '川上から渡る雑賀の小組', anchor: { x: -7, z: -58 }, facing: Math.PI, formation: 'column', colW: 2, width: 6, order: 'attack', aggro: 24, seekRange: 34, morale: 80, fleeDir: { x: -1, z: 0 },
        // 画面外へ出す時も、東岸の川上の道筋（浅瀬を渡り終えた所）から寄せる。
        // 西の高岸へ移すと、道順に戻ろうとする兵が岸の斜面（西三十八歩付近）で止まる。
        spawnPointOK: (x, z) => x >= -10 && x <= -5 && z >= -100 && z <= -54,
        // 11/28 クラウド 雑賀の持ち主：K712（新手は本人の120m 先から）がこの組を西の高岸 (-56,-145) へ立て、すぐ下の道順（浅瀬→物見の場）へ
        //   直に向かって高岸で一点に重なり止まった（せっかち bot 0620・60秒★★）。浅瀬に伏せていた筋の組なので、出所は上の東岸の川上に留める。
        k712here: true, ...(K1227MR ? { capKeep: 7 } : {}) },
        dress([{ type: 'samurai', n: 1, o: { hat: 'jingasa' } }, { type: 'ashigaru', n: 4 }, { type: 'gun', n: 2 }], SAIKA));
      raidT = rt.t;
      // 杭抜き前の川を斜めに横切らず、川上の杭列の外から浅瀬を渡る。
      // 後列も折れ角に沿わせる。一斉に旋回すると西の高岸へ持ち場がはみ出し、浅瀬で止まる。
      // 敵の後列にも道順への復帰を使わせ、高岸へ逸れたまま持ち場へ直進させない。
      raid.fixed = false; raid.order = 'path'; raid.roadColumn = true; raid.followColumnRoad = true;
      raid.path = [[-7, -58], [-4, -14]]; raid.pathIdx = 1;
      raid.onArrive = (q) => { q.order = 'attack'; q.aggro = 30; };
      rt.army.play?.('eshout', { x: -7, z: -58 }, 1.3);
      rt.say('見張り', '川上の浅瀬を渡って来るぞ！　杭抜きの組を守れ！', 4);
      rt.objProgress('main', '川上から渡って来る雑賀の小組を払え');
      rt.marker('monoRaid', () => (raid.routed || !raid.count ? null : raid.center()), '渡って来る雑賀衆', { red: true, group: raid });
    });
  };

  return {
    update(dt) {
      if (done || F.ending || rt.over) return;
      if ((tick -= dt) > 0) return;
      tick = 0.5;
      const p = rt.player.u.pos;
      // 竹束の脇は塞がれやすい。十二歩の内まで寄れば物見とする（11/9 bot が十一歩で止まり、段が進まず刻限切れ）
      // 12/05 クラウド 雑賀の持ち主（K582 一戦4〜7分・描かずの通し _saika_sektrace.mjs：せっかち bot が物見の場の十三〜十八歩手前で
      //   川べりの雑賀衆と三十秒斬り合い、十二歩に入れず物見の段が八十八秒に延びた）：川べりの組と斬り合う所（二十歩の内）からも対岸の柵は見える
      if (!seen && (Math.hypot(p.x - LOOK.x, p.z - LOOK.z) < 20)) reveal();
      if (raid) {
        let live = 0;
        // 遠ざかっただけの敵は払ったことにしない。一分後に残兵へ退く下知を出す。
        for (const u of raid.units) if (ready(u)) live++;
        // 12/05 17:40 UTC クラウド 雑賀の持ち主（K582 一戦4〜7分・携帯の中学生 bot 1726＝625秒・1731＝585秒で始めの段が154〜181秒）：
        //   渡って来た小組の退く刻限を九十→六十秒に（堤の守り手と同じ。数・強さ・道は同じ）
        const withdrawing = live > 0 && rt.t - raidT > 60;
        if (withdrawing) {
          // 寄せた浅瀬へ引く。直線で西岸へ向かうと、まだ抜いていない杭に詰まる。
          raid.focus = null; raid.retreatOnly = true; raid.order = 'path';
          raid.formation = 'column'; raid.colW = 2; raid.holdFire = true; raid.fire = false;
          raid.path = [[-8, -76], [-28, -76], [-40, -60]]; raid.pathIdx = 0;
          raid.onArrive = (q) => { q.order = 'hold'; };
        }
        rt.objProgress('main', withdrawing ? `川上の浅瀬へ雑賀衆${live}人が退く` :
          `渡って来た雑賀衆 ${raid.units.length}人中 残り${live}人`);
        if (!live || withdrawing) {
          done = true;
          rt.unmark('monoRaid');
          if (!live) rt.award((t) => t.side.push('川上から渡った雑賀の小組を払った'), '渡った雑賀の小組を払った');
          rt.say('堀秀政', withdrawing ? '雑賀衆が退いた。今のうちに川底の杭を抜くぞ！' :
            'よし。今のうちに川底の杭を抜くぞ！', 3.5);
          rt.after(3, () => { if (!F.ending && !rt.over) next(); });
        }
      }
    },
  };
}
