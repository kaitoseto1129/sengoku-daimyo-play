// 千石堀城 ③ 6〜9分「虎口の門前」：土橋の上は塀と門の楼から撃たれ、寄せ手がばたばたと倒れる（大損害）。
// 「押せ！止まるな！」。後ろには筒井の新手と数万の後詰。丸太が門を打ち、門が破れると二の丸の根来衆が出て来る。
import { P, NEGORO, HASHIBA, breakStruct, sentries } from './scene.js';
import { SW } from './wide.js';   // 12/09 K834 城の外の野だけ倍
import { troops, host, reports, move, living, fallOne, near } from '../toyo15/kit.js';
import { makeRam } from '../hajo.js';
import { shooterNear } from '../k745_shooter.js';
const K1212SGQ_OFF = typeof location !== 'undefined' && /[?&]k1212sgq=0\b/.test(location.search || '');

const gateApproach = { x: 0, z: -38 };
// 12/24 21:20 UTC クラウド紀州（描かずの当て _sen_s3trace：門が破れた時に立てる『二の丸から出た根来衆』十人が本物の兵の上限 150 で二人に削られ、
//   生き三以下＝niDown で門が破れて十八秒で段が締まり本人の討0〔19:16 の照らしの二戦とも〕）→ 十人を削らず出す（capKeep・数と強さは元の作りどおり）。?k1224s3cap=0 で前
const K1224S3CAP_OFF = typeof location !== 'undefined' && /[?&]k1224s3cap=0\b/.test(location.search || '');
const SEN1212_OFF = typeof location !== 'undefined' && /[?&]sen1212=0\b/.test(location.search || '');

const K1756B6 = !/[?&]k1756b6=0(&|$)/.test(globalThis.location?.search || '');

export default {
  goal: '土橋を渡り、虎口の門を破れ',
  // K1756-104：門が破れた後も右上の一行が「虎口の門を破れ」のままで、次に何をするか分からない → 一行の言葉だけ替える。?k1756kg=0 で前
  line: (rt) => (rt.flags.gate && !rt.flags.gate.alive && !/[?&]k1756kg=0(&|$)/.test(globalThis.location?.search || '') ? '虎口の中の根来衆を討て' : null),
  // 12/24 21:45 UTC クラウド紀州（act bot --mobile 2130 の2戦：根来衆を虎口の口へ寄せても段3 の本人の討0＝本人は門の外の印 (0,-38) で待ち、門の内の根来衆と刃が届かない）
  //   → 門が破れた後は、印を虎口の内の根来衆（門の十四m 内の生きた一人・居なければ門の内 (0,-28)）へ移す（字は同じ）。?k1224s3cap=0 で前
  pin: (rt) => {
    const F = rt.flags, q = F._s3Pin || (F._s3Pin = { x: 0, z: -38, label: '虎口の門' });
    q.x = 0; q.z = -38;
    if (!K1224S3CAP_OFF && F.gate && !F.gate.alive) {
      const u = F.niGuard?.units.find((v) => v.alive && Math.hypot(v.pos.x, v.pos.z + 32) < 14);
      if (u) { q.x = u.pos.x; q.z = u.pos.z; } else q.z = -28;
    }
    return q;
  },
  enter(rt, F) {
    F.s3K0 = rt.stats?.kills || 0; F.niOld = null;   // 12/12 K780：この段で本人が討った数の基
    // この段から再開しても、済んだ外の木戸を閉じたままにしない。
    breakStruct(rt, F.kido);
    // 11/19 クラウド 紀州の持ち主：初めから道の左右に立てた堀の手（s1）が④で百歩歩いて段が長引いた→この段のうちに竹束の所まで詰める（④は元の出る所から）
    if (F.hori && F.hori.count > 0) { move(F.hori, { x: 6, z: -70 }); F.hori.onArrive = (q) => { q.stay = true; q.order = 'hold'; q.dest = null; }; }
    if (F.hase && F.hase.count > 0) { move(F.hase, SW.fw(-6, -84)); F.hase.onArrive = (q) => { q.stay = true; q.order = 'hold'; q.dest = null; }; }
    if (!F.niGuard || F.niGuard.routed || !living(F.niGuard)) F.niGuard = troops(rt, false, '虎口の根来衆', { x: 0, z: -22 }, [{ type: 'ashigaru', n: 14 }, { type: 'gun', n: 4 }, { type: 'samurai', n: 1 }], NEGORO);   // 12/05：①から立てた組を使う
    F.niGuard.stay = true;
    F.gateGuns = sentries(rt, '虎口の楼の鉄砲衆', [{ x: -5, z: -31 }, { x: 5, z: -31 }], 0.07);
    if (F.follow && living(F.follow) >= 8) { F.follow.noAI = false; F.follow.stay = false; } else F.follow = troops(rt, true, '筒井の寄せ手', SW.fw(-4, -100), [{ type: 'ashigaru', n: 14 }, { type: 'busho', n: 1, o: { name: '筒井定次', horse: true, invuln: true } }], { ...HASHIBA, flag: 'umebachi' }, { free: true, ...(K1212SGQ_OFF ? {} : { queue: 'rest' }) });
    // 12/12 23:55 UTC クラウド紀州（重さ・_f19_hikkakari SPAWNLOG：③の始めに『筒井の寄せ手』十五人を一コマで作り 18ms・その一コマ 35〜45ms）→ 名のある将（筒井定次）だけ今のコマで立て、
    //   残りの足軽は一コマ二人ずつ（bhelp の queue 'rest'）。数・並び・姿・強さは同じ。?k1212sgq=0 で前
    // 丸太と先手が木戸の開口を通る間、筒井勢は西側で待ち受ける。
    move(F.follow, { x: -10, z: -49 }, true);
    F.hostRear = host(rt, { ...SW.fw(0, -108), w: 70, d: 24, count: 760, facing: 0, seed: 1104 });
    F.hostRear.advance(18, 60);
    // 11/17 K355（センゴク権兵衛1・2巻）：千石堀の一度目・二度目の寄せは根来の鉄砲に撃ち崩され、堀端に死人が重なった。三度目に火と煙で城の目をつぶして落とした
    // 11/18 夜50-37（journey の見せ場「土橋の上で寄せ手がばたばた倒れる」）：段は四十秒ほどで、倒れるのが三〜四人だけだった。
    //   土橋の先（門の前）に一番手の残りを置き、本人が着く頃までに楼の鉄砲で次々に倒す（組頭の「骸が重なっておる」の絵）。
    //   本物の兵の数は八人だけ足す（倒れた後は亡骸）。字は足さない
    const first = troops(rt, true, '一番手の残り', { x: 0, z: -41 }, [{ type: 'ashigaru', n: 8 }], HASHIBA, { width: 7 });
    first.units.forEach((u, i) => rt.after(1 + i * 0.8 + Math.random() * 0.4, () => { if (u.alive && shooterNear(rt, u.pos.x, u.pos.z, 1, 80)) { u.hp = 0; rt.army.kill(u, null); } }));   // K745：楼の根来の鉄砲兵が八十m 内にいる時だけ倒す
    rt.after(4, () => { if (F.step === 3) rt.say('組頭', '一番手も二番手も、ここで撃ち崩された。堀端を見よ、味方の骸が重なっておる', 3.6); });
    if (living(F.ramG) < 4) {
      F.ramG = troops(rt, true, '新しい丸太の組', { x: 4, z: -62 }, [{ type: 'porter', n: 6, o: { armor: 0x4a4034, flag: null } }], HASHIBA, { aggro: 0, seek: 0 });
      rt.say('人夫頭', '新しい丸太を運べ！', 2.5);
    }
    move(F.ramG, { x: 0, z: -35 });
    // 移動だけでは丸太は門を打たない。木柵の開口へ寄せてから門攻めを命じる。
    // 半数以下の担ぎ手では丸太が止まるため、その場合も上で新しい組に替える。
    // 丸太を届かせた働きで門を破れるようにする。時間だけで開く耐久にはしない。
    // 丸太二十打ぶんを上限とし、担ぎ手が失われた時は下の時間の救済を使う。
    F.gate.hp = Math.min(F.gate.hp, 960);
    F.gate.maxHp = 960;
    F.gate.noTarget = false;
    const approaches = [{ x: -0.6, z: -40 }, { x: 0.6, z: -40 }];
    F.ramG.senRam = true;
    F.ramG.formation = 'column'; F.ramG.colW = 2;
    F.ramG.order = 'assault';
    F.ramG.assault = (u) => {
      if (!F.gate.alive) return null;
      if (u.pos.z < -37.8 && Math.abs(u.pos.x) > 2.8) return approaches[u.slot % 2];
      return F.gate;
    };
    F.ramG.assault.gateOnly = true;
    F.ram = makeRam(rt, { group: F.ramG, gate: { struct: F.gate, get breached() { return !F.gate.alive; } }, kind: '丸太' });
    move(F.friends, { x: 0, z: -40 }, true);
    F.fallT = 0; F.gateIdle = 0; F.gateHp = F.gate.hp; F.gateT = null; F.gateArrived = false; F.gateTouched = false;
    reports(rt, [
      [6, '羽柴秀次', '押せ！　止まるな！　門の前で止まれば撃ち殺されるぞ！'],
      [40, '組頭', '前の者がまた倒れた！　屍を越えて進め！'],
      [75, '使番', '筒井勢、堀を越えに掛かります。堀の底も根来の鉄砲で埋まっております'],
      [115, '羽柴秀次', '門が揺らいだ！　丸太を離すな！'],
      [145, '組頭', '閂が折れかけておる！　あと一息じゃ、楼の鉄砲に構うな！'],
    ].map(([at, who, text]) => [at, who, null, () => {
      // 開門後や次の段では、閉じた門を攻める古い下知を流さない。
      if (F.step === 3 && F.gate.alive) rt.say(who, text, 4);
    }]));
  },
  tick(rt, dt, t) {
    const F = rt.flags;
    // 12/29 K1756-104（文句表「五回のうち二回、始めで倒れる」・描かずの通し 1/2 が虎口で十三秒で倒れた）：虎口の根来衆は本人に群がって
    //   二秒に一太刀。命が半分を切ったら本人への刃を四割にして的を外し、八割へ戻れば元に（数・強さ・味方への刃は同じ）。?k1756b6=0 で前
    if (K1756B6) {
      const P = rt.player?.u;
      if (P?.alive) {
        if (P.hp < P.maxHp * 0.5) F.kHurt = true; else if (P.hp > P.maxHp * 0.8) F.kHurt = false;
        for (const g of [F.niGuard, F.niOld]) if (g) {
          if (g._k1756m === undefined) g._k1756m = g.dmgMultPlayer ?? null;
          g.dmgMultPlayer = F.kHurt ? (g._k1756m ?? g.dmgMult ?? 1) * 0.4 : g._k1756m;
          if (F.kHurt && g.focus === P) g.focus = null;
        }
      }
    }
    if (F.ram) F.ram.tick(dt);
    if (F.gate.alive && !F.gateArrived && near(rt, gateApproach, 8)) {
      F.gateArrived = true;
      rt.say('組頭', '丸太の組を守れ！　虎口の門を打ち破るぞ！', 3);
    }
    // 12/05 07:10 UTC クラウド 紀州の持ち主（act bot 152秒★★「印『虎口の門を打つ所』に着いて6秒なにも起きない」）：組頭の声は門の三十歩手前で
    //   先に出ていて、門に取り付いた時は何も起きなかった。取り付いた時に楼の真下から撃ち下ろされ、すぐ横の味方が倒れる
    if (F.gate.alive && !F.gateTouched && near(rt, P.gate, 5)) {
      F.gateTouched = true;
      rt.say('組頭', '門に取り付いた！　楼の真下は撃ちにくい、今のうちに打ち破れ！', 3.5);
      if (shooterNear(rt, P.gate.x, P.gate.z, 1, 40)) fallOne(rt, [F.follow, F.friends], { x: P.gate.x, z: P.gate.z - 5, r: 6 });   // K745：楼の鉄砲兵が居る時だけ
      F.fallT = Math.min(F.fallT, 4);
    }
    // 門前の大損害：土橋の上の味方が撃たれて倒れる（門が破れるまで）
    if (F.gate.alive && (F.fallT -= dt) <= 0) { F.fallT = 6 + Math.random() * 3; /* 11/18 夜50-37：9〜13秒→6〜9秒（四十秒の段で倒れるのが三〜四人だけ） */ if (shooterNear(rt, 0, -38, 1, 80)) fallOne(rt, [F.follow, F.friends], { x: 0, z: -38, r: 12 }); }   // K745：撃つ根来の鉄砲兵が八十m 内に居る時だけ
    // 生存数だけでは、担ぎ手が道や負傷で止まっていても作業中と見なしてしまう。
    // 実際の門の傷で進みを見て、六十秒打てなければ開門の救済へ進む。
    F.gateIdle = F.gate.hp < F.gateHp ? 0 : F.gateIdle + dt;
    F.gateHp = F.gate.hp;
    // 11/16 iMac act bot：九十秒だれも門を傷つけない時があった（246秒）。新しい丸太は竹束の後ろ（-62）から運び、四十五秒打てなければ開門の救済へ
    // 11/18 クラウド act bot：木戸が早く破れ、段の始め三十秒も丸太が届かないと「九十秒だれも傷つけていない」（231秒）。二十五秒打てなければ開門の救済へ
    if (F.gate.alive && (F.gateIdle >= 25 || t > 175)) {
      breakStruct(rt, F.gate);
    }
    // 丸太などが先に門を破っても、開門後の進行を一度だけ始める。
    if (!F.gate.alive && F.gateT === null) {
      F.gateT = t;
      // 12/12 05:50 UTC 描かずの探り：①から立てた虎口の根来衆は、門が破れる時には四人（生き二人）だけで、すぐ「崩れた」と数えて十八秒で締まり、本人の討0。
      //   生きが八に満たなければ、二の丸から新手の根来衆（十人）が開いた虎口へ出て来る（布陣の二の丸の根来衆の分・前の残りもそのまま戦う）
      if (!SEN1212_OFF && living(F.niGuard) < 8) {
        F.niOld = F.niGuard; F.niOld.stay = false; F.niOld.noAI = false; F.niOld.order = 'attack';
        F.niGuard = troops(rt, false, '二の丸から出た根来衆', { x: 0, z: -22 }, [{ type: 'ashigaru', n: 9 }, { type: 'samurai', n: 1 }], NEGORO, { free: true, aggro: 30, seek: 30, ...(K1224S3CAP_OFF ? {} : { capKeep: 10 }) });
        // 12/25 03:55 UTC クラウド紀州（描かずの当て _sen_s3trace：十人は共通の隠し〔spawn_hide.js の陣の出所〕で布陣の陣 (-86,22) に移され、
        //   虎口まで三十秒歩いて来た＝門が破れても本人の前に敵が居ない）→ 二の丸の内（開いた虎口の奥）からその場で出す（popOk・数と強さは同じ）。?k1225s3pop=0 で前
        if (!/[?&]k1225s3pop=0\b/.test(typeof location !== 'undefined' ? location.search || '' : '')) F.niGuard.popOk = true;
      }
      F.niGuard.stay = false; move(F.niGuard, { x: 0, z: -36 }, true); F.niGuard.aggro = 16;
      // 12/12 K780：bot 4戦で段3 の本人の討ち取り 0〜1（筒井の寄せ手が虎口の根来衆を先に討ち切る）。虎口の根来衆は味方の刃では浅手だけ（数と強さは同じ）
      if (!SEN1212_OFF) for (const u of F.niGuard.units) u.takeNonPlayer = 0.35;
      // 12/12 13:35 UTC クラウド紀州（08:45 の [未] 段3 の本人の討0）：0.35 でも act bot 2戦の一つで段3 の本人の討0（西の先手 sgH1 が虎口の前 (−10,−40) で根来衆と斬り合い先に討ち切る）。
      //   太田 s1（0.12）・杉坊の頭（0.15）と同じく、虎口の根来衆と前の残り（niOld）は味方の刃では浅手 0.15 だけ（本人の刃・数・強さ・寄せ手の置き場は同じ）。?k1212ni=0 で前
      if (!SEN1212_OFF && !/[?&]k1212ni=0\b/.test(typeof location !== 'undefined' ? location.search || '' : '')) for (const g of [F.niGuard, F.niOld]) if (g) for (const u of g.units) u.takeNonPlayer = 0.15;
      // 12/12 05:30 UTC：浅手の後も bot 2戦で段3 の本人の討0（本人は門の手前で待ち、根来衆は (0,-36) で筒井の寄せ手と斬り合う）。
      //   虎口の根来衆は門を破った本人へまっすぐ斬りかかる（s1 の三組目の雑賀衆と同じ focus・数と強さは同じ）
      if (!SEN1212_OFF && rt.player?.u?.alive) F.niGuard.focus = rt.player.u;
      // 開いた虎口を持ち場にして迎撃する。移動のままでは六歩より先の寄せ手を狙えない。
      F.niGuard.order = 'attack';
      // 12/24 21:40 UTC クラウド紀州（act bot --mobile 2123 の2戦：十人そろった後も段3 は九十五秒・本人の討0〔根来衆は二の丸の持ち場 (0,-22) の手前 (0,-14) で構え、
      //   本人は虎口の印 (0,-38) で待つ＝刃が届かず七十秒の刻限で締まる〕）→ 根来衆の持ち場を開いた虎口の口 (0,-34) へ移し、門を破った本人へ打って出る（数と強さは同じ）。?k1224s3cap=0 で前
      if (!K1224S3CAP_OFF) F.niGuard.anchor = { x: 0, z: -34 };
      rt.say('羽柴秀次', '虎口が開いた！　二の丸へ斬り込め！', 3);
    }
    // 12/05 18:30 UTC クラウド 紀州の持ち主：段2 と同じく、右上の一行に門までの道のり・門の打ち破りの進み（一割ごと）・開いた虎口の根来衆の残りを出す（数・強さは同じ）
    if (rt.objProgress) {
      const me = rt.player.u.pos;
      rt.objProgress('main', F.gate.alive
        ? (near(rt, gateApproach, 12) ? `虎口の門の打ち破り ${Math.min(9, Math.floor((1 - F.gate.hp / (F.gate.maxHp || 960)) * 10))}割` : `虎口の門まで あと${Math.max(10, Math.round(Math.hypot(me.x - gateApproach.x, me.z - gateApproach.z) / 10) * 10)}m`)
        : `虎口の根来衆 あと${living(F.niGuard)}人`);
    }
    // 12/12 UTC クラウド 紀州の一時間の持ち主（K780「任務は本人がやらないと進まない」）：act bot --mobile 2戦とも段3 の本人の討ち取り0
    //   （門が破れて十八秒・門の十八歩内で締まり、開いた虎口の根来衆と斬り合う前に次へ）。本人がこの段で二人討つか、虎口の根来衆が崩れるまで締めない
    //   （刻限は門が破れて七十秒・数と強さは同じ）。?sen1212=0 で前
    const mine = (rt.stats?.kills || 0) - F.s3K0, niDown = !F.niGuard || F.niGuard.routed || living(F.niGuard) <= 3;
    return !F.gate.alive && t - F.gateT > 18 && near(rt, P.gate, 18) && (SEN1212_OFF || mine >= 2 || niDown || t - F.gateT > 70);
  },
  leave(rt, F) {
    // 開門の救済でも丸太を片付け、担ぎ手を狭い虎口に残さない。
    breakStruct(rt, F.gate);
    if (F.ram) F.ram.tick(0);
    if (F.ramG) {
      F.ramG.senRam = false; F.ramG.assault = null;
      move(F.ramG, { x: -8, z: -56 }); F.ramG.onArrive = (q) => { q.order = 'hold'; q.dest = null; };   // 11/19 06:30：退いた丸太の組が着いた後も歩みの下知のまま百秒（止まり）→着いたら休む
    }
  },
  foes: (rt) => [rt.flags.niGuard, rt.flags.niOld].filter(Boolean),
  botLeash: 26,
  max: Infinity,
};
